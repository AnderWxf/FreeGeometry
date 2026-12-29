import * as THREE from "three";
import { ComCreate } from "../ComCreate";
import { ActionContext3D } from "../../Active";
import { Global } from "../../../../core/Global";
import { ActPickPoint2 } from "../../acts/ActPickPoint2";
import { Brep2Builder } from "../../../../geometry/algorithm/builder/Brep2Builder";
import { Vector2 } from "../../../../math/Math";
import { BrepMeshBuilder } from "../../../BrepMeshBuilder";
import type { CommandExecuter } from "../../CommandExecuter";
import { GeomType } from "../../../../core/Constents";
import { CreateGeomUserData, type UserData } from "../../../UserData";
import { CurveBuilder } from "../../../../geometry/algorithm/builder/CurveBuilder";
import { PI2 } from "../../../../math/MathUtils";
import { Edge2 } from "../../../../geometry/data/brep/Brep2";
import type { Edge2Algo } from "../../../../geometry/algorithm/brep/Brep2Algo";
import { ActPickObject } from "../../acts/ActPickObject";
import { Equidistant2Data } from "../../../../geometry/data/base/curve2/Equidistant2Data";
import { Transform2 } from "../../../../geometry/data/base/Transform2";


/**
 * Create command class.
 * 格式：命令类型 center.x center.y begin.x begin.y end.x end.y isForward uuid
 */
class CreateEquidistant2Com extends ComCreate {
  edge: Edge2;
  algo: Edge2Algo;

  point: Vector2;
  private d: number = undefined;

  constructor(executer: CommandExecuter, text: string) {
    super(executer, text);
    this.type = GeomType.DRAW_CURVE2_EQ;
  }
  async exec(): Promise<void> {
    let str = this._text;
    let paras = str.split(' ');
    let userData = CreateGeomUserData(this.type);
    // 指定了对象
    if (paras.length >= 2) {
      let selects = Global.scene.getObjectsByUUIDs(paras.slice(1));
      this.d = new Number(paras[2]).valueOf();
      if (selects.length) {
        this.edge = selects[0].userData.original as Edge2;
      }
    } else {
      // 寻找已经选好的目标
      if (Global.select.selectedObjects.length > 0) {
        for (let i = 0; i < Global.select.selectedObjects.length; i++) {
          let select = Global.select.selectedObjects[i];
          if (select.userData.original instanceof Edge2) {
            this.edge = select.userData.original;
            break;
          }
        }
      }
    }
    this.bind(window);
    let context: ActionContext3D = new ActionContext3D(Global.scene.scene, Global.camera, Global.renderer, Global.select);

    while (!this.edge) {
      let act_pick_obj = new ActPickObject();
      await act_pick_obj.execute(context);
      if (this._isCancel || act_pick_obj.isCancel) { this.cancel(); return; }

      // 只能选择二维边类型
      if (act_pick_obj.result) {
        let geo = act_pick_obj.result;
        if (geo.userData.type >= GeomType.DRAW_CURVE2_L && geo.userData.type < GeomType.DRAW_SURFACE_CI) {
          if (geo.userData.type != GeomType.DRAW_CURVE2_PO
            && geo.userData.type != GeomType.DRAW_CURVE2_RC
          ) {
            if (geo.userData.original instanceof Edge2) {
              let original = geo.userData.original as Edge2;
              this.edge = original;
            }
          }
        }
      }
    }

    if (this.d == undefined) {
      this.bind(window);
      let context: ActionContext3D = new ActionContext3D(Global.scene.scene, Global.camera, Global.renderer, Global.select);

      let act_pick_end = new ActPickPoint2();
      await act_pick_end.execute(context);
      if (this._isCancel || act_pick_end.isCancel) { this.cancel(); return; }
      this.point = new Vector2(act_pick_end.result.x, act_pick_end.result.y);
      let alg = CurveBuilder.Algorithm2ByData(this.edge.curve);
      let u = alg.u(this.point);
      let n = alg.n(u);
      let p = alg.p(u);
      let v = this.point.sub(p);
      this.d = v.dot(n);
    }
    let curve = new Equidistant2Data(new Transform2, this.edge.curve.clone(), this.d);
    // 创建一个曲线段
    let edge = Brep2Builder.BuildEdge2FromCurve2(curve, this.edge.u.x, this.edge.u.y);
    if (paras.length >= 2) { edge.uuid = paras[1]; }
    let geo = BrepMeshBuilder.BuildEdge2Mesh(edge, userData.color);
    userData.original = edge;
    geo.userData = userData;
    this.results = geo;
    this._text = paras[0]
      + ' ' + edge.uuid
      + ' ' + this.d;

    let alg = CurveBuilder.Algorithm2ByData(edge.curve);
    let endPoint = alg.p(edge.u.y);
    this.point.set(endPoint.x, endPoint.y);
    userData.assistPoints.push({ p: this.point, c: THREE.Color.NAMES.darkblue });
    this.assists.push(this.createAssistPoint(userData.assistPoints[userData.assistPoints.length - 1]));
    Global.scene.add(this.assists[this.assists.length - 1]);

    this.done();
  }
  onMouseMoveExec(event: MouseEvent) {
    if (this._isCancel) { this.cancel(); return; }
    if (this.edge && !this.point) {
      if (this.tempResult) {
        Global.scene.remove(this.tempResult);
      }
      let point: Vector2 = Global.select.overedPoint ? new Vector2(Global.select.overedPoint.x, Global.select.overedPoint.y) : new Vector2(0, 0);
      let alg = CurveBuilder.Algorithm2ByData(this.edge.curve);
      let u = alg.u(point);
      let n = alg.n(u);
      let p = alg.p(u);
      let v = point.sub(p);
      let d = v.dot(n);
      let curve = new Equidistant2Data(new Transform2, this.edge.curve.clone(), d);
      // 创建一个临时曲线段
      let edge = Brep2Builder.BuildEdge2FromCurve2(curve, this.edge.u.x, this.edge.u.y);
      let t = BrepMeshBuilder.BuildEdge2Mesh(edge, THREE.Color.NAMES.gray, undefined, 0);
      t.name = "temp";
      this.tempResult = t;
      Global.scene.add(this.tempResult);
    }
  };

  override bind(window: Window) {
    super.bind(window);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
  }
  override unbind(window: Window) {
    super.unbind(window);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
  }
}
export { CreateEquidistant2Com };