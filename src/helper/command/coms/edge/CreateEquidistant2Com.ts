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
import { Edge2 } from "../../../../geometry/data/brep/Brep2";
import { Edge2Algo } from "../../../../geometry/algorithm/brep/Brep2Algo";
import { ActPickObject } from "../../acts/ActPickObject";
import { Equidistant2Data } from "../../../../geometry/data/base/curve2/Equidistant2Data";
import { Transform2 } from "../../../../geometry/data/base/Transform2";


/**
 * Create command class.
 * 格式：命令类型 d uuid0 uuid1 uuid2...
 */
class CreateEquidistant2Com extends ComCreate {
  private _edges: Edge2[];
  private _algos: Edge2Algo[];

  private _point: Vector2;
  private _d: number = undefined;
  private _isSelected: boolean = false;

  constructor(executer: CommandExecuter, text: string) {
    super(executer, text);
    this.type = GeomType.DRAW_CURVE2_EQ;
    this._edges = [];
    this._algos = [];
  }
  async exec(): Promise<void> {
    let str = this._text;
    let paras = str.split(' ');
    let userData = CreateGeomUserData(this.type);
    let selects: THREE.Object3D[] = [];
    // 指定了对象
    if (paras.length >= 2) {
      this._d = new Number(paras[1]).valueOf();
      if (paras.length >= 3) {
        let objs = Global.scene.getObjectsByUUIDs(paras.slice(3));
        selects.push(...objs);
      } else {
        if (Global.select.selectedObjects.length > 0) {
          selects.push(...Global.select.selectedObjects);
        }
      }
    } else {
      // 寻找已经选好的目标
      if (Global.select.selectedObjects.length > 0) {
        selects.push(...Global.select.selectedObjects);
      }
    }
    for (let i = 0; i < selects.length; i++) {
      let select = Global.select.selectedObjects[i];
      if (select.userData.original instanceof Edge2) {
        this._edges.push(select.userData.original);
      }
      if (select.userData.original instanceof Array && select.userData.original[0] instanceof Edge2) {
        this._edges.push(...select.userData.original);
      }
    }

    this.bind(window);
    let context: ActionContext3D = new ActionContext3D(Global.scene.scene, Global.camera, Global.renderer, Global.select);

    if (this._edges.length == 0) {
      while (!this.isDone && !this.isCancel && !this._isSelected) {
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
                this._edges.push(original);
              }
              if (geo.userData.original instanceof Array && geo.userData.original[0] instanceof Edge2) {
                let original = geo.userData.original as Edge2[];
                this._edges.push(...original);
              }
            }
          }
        }
      }
    }
    if (this._edges.length == 0) {
      this.cancel(); return;
    }
    if (this._d == undefined) {
      this.bind(window);
      let context: ActionContext3D = new ActionContext3D(Global.scene.scene, Global.camera, Global.renderer, Global.select);

      let act_pick_end = new ActPickPoint2();
      await act_pick_end.execute(context);
      if (this._isCancel || act_pick_end.isCancel) { this.cancel(); return; }
      this._point = new Vector2(act_pick_end.result.x, act_pick_end.result.y);
      let e = this._edges[0];
      let alg = new Edge2Algo(e);
      let u = alg.uf(this._point);
      let n = alg.n(u);
      let p = alg.p(u);
      let v = this._point.sub(p);
      this._d = v.dot(n);

    }
    let edges: Edge2[] = [];
    for (let i = 0; i < this._edges.length; i++) {
      let e = this._edges[i];
      let dir = e.isPositive() ? 1 : -1;
      let curve = new Equidistant2Data(new Transform2, e.curve.clone(), this._d * dir);
      // 创建一个曲线段
      let edge = Brep2Builder.BuildEdge2FromCurve2(curve, e.u.x, e.u.y);
      if (paras.length > 2 + i) { edge.uuid = paras[2 + i]; }
      edges.push(edge);
    }
    let geo: THREE.Line;
    if (edges.length == 1) {
      geo = BrepMeshBuilder.BuildEdge2Mesh(edges[0], userData.color);
      userData.original = edges[0];
    } else {
      geo = BrepMeshBuilder.BuildEdge2sMesh(edges, userData.color);
      userData.original = edges;

    }
    this._text = paras[0]
      + ' ' + this._d;
    for (let i = 0; i < edges.length; i++) {
      this._text += ' ' + edges[i].uuid;
    }
    geo.userData = userData;
    this.results = geo;

    userData.assistPoints.push({ p: this._point, c: THREE.Color.NAMES.darkblue });
    this.assists.push(this.createAssistPoint(userData.assistPoints[userData.assistPoints.length - 1]));
    Global.scene.add(this.assists[this.assists.length - 1]);

    this.done();
  }
  onMouseMoveExec(event: MouseEvent) {
    if (this._isCancel) { this.cancel(); return; }
    if (this._edges.length && !this._point) {
      if (this.tempResult) {
        Global.scene.remove(this.tempResult);
      }
      let point: Vector2 = Global.select.overedPoint ? new Vector2(Global.select.overedPoint.x, Global.select.overedPoint.y) : new Vector2(0, 0);
      let e = this._edges[0];
      let alg = new Edge2Algo(e);
      let u = alg.uf(point);
      let n = alg.n(u);
      let p = alg.p(u);
      let v = point.sub(p);
      let d = v.dot(n);
      let edges: Edge2[] = [];
      for (let i = 0; i < this._edges.length; i++) {
        let e = this._edges[i];
        let dir = e.isPositive() ? 1 : -1;
        let curve = new Equidistant2Data(new Transform2, e.curve.clone(), d * dir);
        let edge = Brep2Builder.BuildEdge2FromCurve2(curve, e.u.x, e.u.y);
        edges.push(edge);
      }
      // 创建一个临时曲线段
      let t = BrepMeshBuilder.BuildEdge2sMesh(edges, THREE.Color.NAMES.gray, undefined, 0);
      t.name = "temp";
      this.tempResult = t;
      Global.scene.add(this.tempResult);
    }
  };
  override onKeyDownExec(event: KeyboardEvent) {
    super.onKeyDownExec(event);
    switch (event.code) {
      case "Enter":
      case "NumpadEnter":
        this._isSelected = true;
        break;
    }
  }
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