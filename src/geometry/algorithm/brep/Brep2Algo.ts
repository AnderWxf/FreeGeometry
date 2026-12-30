import { Vector2 } from "../../../math/Math";
import { MathUtils, PI2, PI_2 } from "../../..//math/MathUtils";
import { Arc2Data } from "../../data/base/curve2/Arc2Data";
import { Line2Data } from "../../data/base/curve2/Line2Data";
import type { Curve2Data } from "../../data/base/Curve2Data";
import { Point2Data } from "../../data/base/Point2Data";
import { Coedge2, Loop2, Vertice2, type Digraph2, type Edge2, type Face2 } from "../../data/brep/Brep2";
import type { Curve2Algo } from "../base/Curve2Algo";
import { CurveBuilder } from "../builder/CurveBuilder";
import { Curve2Inter } from "../relation/intersection/Curve2Inter";
import type { InterOfFace2 } from "../relation/intersection/Brep2Inter";

class Edge2Algo {
  private _e: Edge2;
  private _algo: Curve2Algo;
  constructor(e: Edge2) {
    this._e = e;
    this._algo = CurveBuilder.Algorithm2ByData(e.curve);
  }

  /**
   * point on ? (at boder or at inner)
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointOn(p: Vector2, tol0: number, tol1: number): boolean {
    if (!this.isSpacePoint(p, tol0, tol1)) {
      return false;
    }
    if (this.isPointAtBoder(p, tol0, tol1)) {
      return true;
    }

    if (this.isPointAtInner(p, tol0, tol1)) {
      return true;
    }

    return false;
  }

  /**
   * point in curve space ?
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isSpacePoint(p: Vector2, tol0: number, tol1: number): boolean {
    let u = this._algo.u(p);
    let p_ = this._algo.p(u);

    return p.distanceTo(p_) <= tol0;
  }

  /**
   * point at inner ? 
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointAtInner(p: Vector2, tol0: number, tol1: number): boolean {
    if (!this.isSpacePoint(p, tol0, tol1)) {
      return false;
    }
    let u = this._algo.u(p);
    let umin = Math.min(this._e.u.x, this._e.u.y);
    let umax = Math.max(this._e.u.x, this._e.u.y);
    return (u > umin && u < umax);
  }

  /**
   * point at boder?
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   */
  isPointAtBoder(p: Vector2, tol0: number, tol1: number): boolean {
    let begin = this.getBeginPoint();
    if (p.distanceTo(begin) <= tol0) {
      return true;
    }

    let end = this.getEndPoint();
    if (p.distanceTo(end) <= tol0) {
      return true;
    }
    return false;
  }

  // u ∈ (a,b)
  isInURange(u: number): boolean {
    let ur = this._e.ur;
    return u > ur.x && u < ur.y;
  }
  // u ∈ [a,b]
  isOnURange(u: number, tol1: number): boolean {
    let ur = this._e.ur;
    return Math.abs(u - ur.x) <= tol1
      || Math.abs(u - ur.y) <= tol1
      || this.isInURange(u);
  }
  // u ∈ (a,b) ∈ [0,period)
  isInURangePeriod(u: number, period: number, tol1: number): boolean {
    return this._e.isInURangePeriod(u, period, tol1);
  }

  // u ∈ [a,b] ∈ [0,period)
  isOnURangePeriod(u: number, period: number, tol1: number): boolean {
    return this._e.isOnURangePeriod(u, period, tol1);
  }

  getBeginPoint(): Vector2 {
    return this.p(this.u.x);
  }
  getEndPoint(): Vector2 {
    return this.p(this.u.y);
  }
  getBeginTangent(): Vector2 {
    return this.t(this.u.x);
  }
  getEndTangent(): Vector2 {
    return this.t(this.u.y);
  }
  p(u: number): Vector2 {
    return this._algo.p(u);
  }
  t(u: number): Vector2 {
    return this._e.isPositive() ? this._algo.t(u) : this._algo.t(u).negate();
  }
  n(u: number): Vector2 {
    let t = this.t(u);
    return new Vector2(-t.y, t.x);
  }
  d(u: number): Vector2 {
    return this._e.isPositive() ? this._algo.d(u) : this._algo.d(u).negate();
  }
  //U function
  uf(p: Vector2): number {
    return this._algo.u(p);
  }
  //the G(general) function 
  gf(p: Vector2): number {
    return this._algo.g(p);
  }
  get e(): Edge2 {
    return this._e;
  }
  /**
   * v0 of Coedge. being.
   *
   */
  get v0(): Vertice2 {
    return this._e.v0;
  }

  /**
   * v1 of Coedge. end.
   *
   */
  get v1(): Vertice2 {
    return this._e.v1;
  }
  get u(): Vector2 {
    return this._e.u.clone();
  }
  /**
   * Use Green's theorem to calculate the area of the curve between u0 and u1.
   * @retun {number} 
   */
  da(): number {
    let u = this.u;
    return this._algo.da(u.x, u.y);
  }
}
class Coedge2Algo {
  private _f: Face2;
  private _c: Coedge2;
  private _curve: Curve2Algo;
  private _ins: Coedge2Algo[];
  private _outs: Coedge2Algo[];
  constructor(c: Coedge2, face?: Face2) {
    this._c = c;
    this._f = face;
    // let curveData: Curve2Data = c.e.curve;
    // if (face && c.e.curvei != -1) {
    //   // Use the curve data from the face if available
    //   curveData = face.curves[c.e.curvei];
    // }
    this._curve = CurveBuilder.Algorithm2ByData(c.e.curve);
    this._ins = [];
    this._outs = [];
  }
  // Get the next coedge in the loop, return null if no next coedge or all next coedges have been visited.
  getNext(visited: Coedge2Algo[] = []): Coedge2Algo {
    if (this._outs.length == 1) {
      let out = this._outs[0];
      if (!visited.includes(out)) {
        return out;
      }
    } else if (this._outs.length > 1) {
      for (let i = 0; i < this._outs.length; i++) {
        let out = this._outs[i];
        if (!visited.includes(out)
          && out._f != this._f
        ) {
          return out;
        }
      }
    }
    return null;
  }

  /**
   * point on ? (at boder or at inner)
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointOn(p: Vector2, tol0: number, tol1: number): boolean {
    if (!this.isSpacePoint(p, tol0, tol1)) {
      return false;
    }
    if (this.isPointAtBoder(p, tol0, tol1)) {
      return true;
    }

    if (this.isPointAtInner(p, tol0, tol1)) {
      return true;
    }

    return false;
  }

  /**
   * point in curve space ?
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isSpacePoint(p: Vector2, tol0: number, tol1: number): boolean {
    let u = this._curve.u(p);
    let p_ = this._curve.p(u);
    return p.distanceTo(p_) <= tol0;
  }

  /**
   * point on ? (at boder or at inner)
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointAtInner(p: Vector2, tol0: number, tol1: number): boolean {
    let u = this._curve.u(p);

    if (this.curve.dat instanceof Arc2Data) {
      return this.isInURangePeriod(u, PI2, tol1);
    } else {
      return this.isInURange(u);
    }
  }

  /**
   * point at boder?
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   */
  isPointAtBoder(p: Vector2, tol0: number, tol1: number): boolean {
    let begin = this.getBeginPoint();
    if (p.distanceTo(begin) <= tol0) {
      return true;
    }

    let end = this.getEndPoint();
    if (p.distanceTo(end) <= tol0) {
      return true;
    }
    return false;
  }

  addIn(coedgeAlgo: Coedge2Algo) {
    if (!this._ins.includes(coedgeAlgo)) {
      this._ins.push(coedgeAlgo);
    }
  }
  addOut(coedgeAlgo: Coedge2Algo) {
    if (!this._outs.includes(coedgeAlgo)) {
      this._outs.push(coedgeAlgo);
    }
  }
  outSort() {
    let t0 = this.t(this.u.y);
    this._outs.sort((a, b) => {
      if (a._f != this._f && b._f == this._f) {
        return -1;
      }
      let t1 = a.t(a.u.x);
      let t2 = b.t(b.u.x);
      let angleA = t0.angleTo(t1);
      let angleB = t0.angleTo(t2);
      return angleA - angleB;
    });
  }
  getBeginPoint(): Vector2 {
    return this.p(this.u.x);
  }
  getEndPoint(): Vector2 {
    return this.p(this.u.y);
  }
  getBeginTangent(): Vector2 {
    return this.t(this.u.x);
  }
  getEndTangent(): Vector2 {
    return this.t(this.u.y);
  }
  p(u: number): Vector2 {
    return this._curve.p(u);
  }
  t(u: number): Vector2 {
    return this._c.isPositive() ? this._curve.t(u) : this._curve.t(u).negate();
  }
  n(u: number): Vector2 {
    return this._c.isPositive() ? this._curve.n(u) : this._curve.n(u).negate();
  }
  d(u: number): Vector2 {
    return this._c.isPositive() ? this._curve.d(u) : this._curve.d(u).negate();
  }
  // u == a || u == b
  isOnUBoder(u: number, tol1: number): boolean {
    let ur = this._c.e.ur;
    return Math.abs(u - ur.x) <= tol1
      || Math.abs(u - ur.y) <= tol1;
  }
  // u ∈ (a,b)
  isInURange(u: number): boolean {
    let ur = this._c.e.ur;
    return u > ur.x && u < ur.y;
  }
  // u ∈ [a,b]
  isOnURange(u: number, tol1: number): boolean {
    let ur = this._c.e.ur;
    return Math.abs(u - ur.x) <= tol1
      || Math.abs(u - ur.y) <= tol1
      || this.isInURange(u);
  }
  // u ∈ (a,b) ∈ [0,period)
  isInURangePeriod(u: number, period: number, tol1: number): boolean {
    return this._c.e.isInURangePeriod(u, period, tol1);
  }

  // u ∈ [a,b] ∈ [0,period)
  isOnURangePeriod(u: number, period: number, tol1: number): boolean {
    return this._c.e.isOnURangePeriod(u, period, tol1);
  }

  get ur(): Vector2 {
    return this._c.e.ur;
  }

  get c(): Coedge2 {
    return this._c;
  }

  get f(): Face2 {
    return this._f;
  }

  /**
   * v0 of Coedge. being.
   *
   */
  get v0(): Vertice2 {
    if (this._c.isForward) {
      return this._c.e.v0;
    } else {
      return this._c.e.v1;
    }
  }

  /**
   * v0 of Coedge. being.
   *
   */
  set v0(v: Vertice2) {
    if (this._c.isForward) {
      this._c.e.v0 = v;
    } else {
      this._c.e.v1 = v;
    }
  }

  /**
   * v1 of Coedge. end.
   *
   */
  get v1(): Vertice2 {
    if (this._c.isForward) {
      return this._c.e.v1;
    } else {
      return this._c.e.v0;
    }
  }

  /**
   * v1 of Coedge. end.
   *
   */
  set v1(v: Vertice2) {
    if (this._c.isForward) {
      this._c.e.v1 = v;
    } else {
      this._c.e.v0 = v;
    }
  }

  get u(): Vector2 {
    if (this._c.isForward) {
      return this._c.e.u.clone();
    } else {
      return new Vector2(this._c.e.u.y, this._c.e.u.x);
    }
  }

  get curve(): Curve2Algo {
    return this._curve;
  }

  /**
   * Use Green's theorem to calculate the area of the curve between u0 and u1.
   * @retun {number} 
   */
  da(): number {
    let u = this.u;
    return this._curve.da(u.x, u.y);
  }

  getRing(): Coedge2Algo {
    for (let i = 0; i < this._outs.length; i++) {
      if (this._outs[i].v1 == this.v0) {
        return this._outs[i];
      }
    }
    return null;
  }

  isPositive() {
    return this._c.isPositive();
  }

  reverse() {
    this._c.isForward = !this._c.isForward;
  }
}
class Loop2Algo {
  private _l: Loop2;
  private _coedges: Coedge2Algo[];
  constructor(l: Loop2, face?: Face2) {
    this._l = l;
    this._coedges = [];
    for (let i = 0; i < l.coedges.length; i++) {
      this._coedges.push(new Coedge2Algo(l.coedges[i], face));
    }
  }

  /**
   * Use Green's theorem to calculate the directed area of the curve loop.
   * S = 1/2∮C(xdy − ydx)
   * Area = 1/2 segments∑​ ∫ t0​ t1​ (x(t)dy/dt​ − y(t)dx/dt)dt
   * @retun {number} 
   */
  area(): number {
    let area = 0;
    let algos = this._coedges;
    let count = algos.length;
    for (let i = 0; i < count; i++) {
      area += algos[i].da();
    }
    return area;
  }

  /**
   * directed area > 0? 
   */
  isPositive() {
    return this.area() > 0;
  }

  reverse() {
    this._l.coedges = this._l.coedges.reverse();
    this._coedges = this._coedges.reverse();
    this._coedges.forEach((algo) => {
      algo.reverse();
    });
  }

  /**
   * get a random point on the border of the loop.
   */
  getRandomBorderPoint(): Vector2 {
    let random = Math.floor(0.5 * this._coedges.length);
    let u = this._coedges[random].u;
    let t = u.x + (u.y - u.x) * 0.5;
    return this._coedges[random].p(t);
  }

  /**
   * get a random point inside the loop.
   */
  getRandomInsidePoint(): Vector2 {
    let index = Math.floor(0.5 * this._coedges.length);
    let algo = this._coedges[index];
    let u = algo.u.x + (algo.u.y - algo.u.x) * 0.5;
    let d = algo.n(u).multiplyScalar(0.01);
    let p = algo.p(u).add(d);
    return p;
  }

  /**
   * point on coedge ? (at boder)
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointOnBoder(p: Vector2, tol0: number, tol1: number): boolean {
    for (let i = 0; i < this._coedges.length; i++) {
      if (this._coedges[i].isPointOn(p, tol0, tol1)) {
        return true;
      }
    }
    return false;
  }
  /**
   * point at loop inner?
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointAtInner(p: Vector2, tol0: number, tol1: number): boolean {
    // 获得一条水平射线
    let ray = new Line2Data(); ray.trans.pos = p;
    let rayAlgo = CurveBuilder.Algorithm2ByData(ray);
    // 计算射线与所有边的交点->判断交点是否穿透点->穿有点是奇数在轮廓内部，反之在轮廓外部。
    let algos = this._coedges;
    // 穿透点数组
    let cross: Vector2[] = [];
    let count = algos.length;
    for (let i = 0; i < algos.length; i++) {
      let currAlgo = algos[i];
      let curve = currAlgo.curve.dat;
      let inters = Curve2Inter.X(ray, curve, tol0, tol1);
      let precAlgo = algos[(i + count - 1) % count];
      let nextAlgo = algos[(i + count + 1) % count];
      for (let j = 0; j < inters.length; j++) {
        let inter = inters[j];
        // 交点在射线原点
        if (p.distanceTo(inter.p) <= tol0) {
          continue;
        }
        // 射线反向的直接跳过
        if (inter.u0 < 0) {
          continue;
        }
        // 是否为穿透点判定：
        // A 如果交点在曲线内部，取曲线在交点上的切线，若射线与切线重合，则是切点，不认为是穿透点。
        let u = currAlgo.u;
        if (currAlgo.curve.dat instanceof Arc2Data) {
          if (!currAlgo.isOnUBoder(inter.u1, tol1) && currAlgo.isInURangePeriod(inter.u1, PI2, tol1)) {
            let d = currAlgo.t(inter.u1);//切线方向
            // 如果是水平切线，就是切点
            if (Math.abs(d.y) <= tol1) {
              //不认为是穿透点。
              continue;
            }
            cross.push(inter.p);
            continue;
          }
        } else {
          if (!currAlgo.isOnUBoder(inter.u1, tol1) && currAlgo.isInURange(inter.u1)) {
            let d = currAlgo.t(inter.u1);//切线方向
            // 如果是水平切线，就是切点
            if (Math.abs(d.y) <= tol1) {
              //不认为是穿透点。
              continue;
            }
            cross.push(inter.p);
            continue;
          }
        }

        // B 如果交点在曲线两端，取交点在前后两段很小范围内的两个点，检查两个点是否同在射线的左侧或者右侧。
        //   如果同在射线的左侧或者右侧，则是切点，不认为是穿透点。
        //取交点在射线前后很小范围内的两个点
        if (currAlgo.isOnUBoder(inter.u1, tol1)) {
          let rayTange = new Vector2(1, 0);
          let frontPoint: Vector2 = null;
          let backPoint: Vector2 = null;
          // 交点是当前段的起点
          if (Math.abs(inter.u1 - u.x) <= tol1) {
            // 取前一段的终点附近点和当前段起点附近点
            frontPoint = precAlgo.p(precAlgo.u.y - 1e-4);
            backPoint = currAlgo.p(currAlgo.u.x + 1e-4);
          }
          // 交点是当前段的终点
          if (Math.abs(inter.u1 - u.y) <= tol1) {
            // 取当前段的终点附近点和下一段的段起点附近点
            frontPoint = currAlgo.p(precAlgo.u.y - 1e-4);
            backPoint = nextAlgo.p(nextAlgo.u.x + 1e-4);
          }

          if (frontPoint && backPoint) {
            let frontVector = frontPoint.clone().sub(inter.p).normalize();
            let backVector = backPoint.clone().sub(inter.p).normalize();
            let frontCross = rayTange.cross(frontVector);
            let backCross = rayTange.cross(backVector);
            // 叉乘结果异号，说明两个点分处在曲线的不同侧，是穿透点。
            let t = frontCross * backCross;
            if (Math.abs(t) > tol0 && t < 0) {
              cross.push(inter.p);
            }
          }
        }
      }
    }

    // 去掉重复点
    for (let i = cross.length - 1; i > 0; i--) {
      let curr = cross[i];
      for (let j = 0; j < i; j++) {
        let befor = cross[j];
        if (curr.distanceTo(befor) <= tol0) {
          cross.splice(i, 1);
          break;
        }
      }
    }
    // 根据剩余交点个数的奇数/偶数，判断点的位置。
    let ret = cross.length % 2 == 1;
    return ret;
  }

  get coedges(): Coedge2Algo[] {
    return this._coedges;
  }

  get loop(): Loop2 {
    return this._l;
  }
}

class Face2Algo {
  private _f: Face2;
  private _balgo: Loop2Algo;
  private _halgos: Loop2Algo[];
  constructor(f: Face2) {
    this._f = f;
    this._balgo = new Loop2Algo(f.border, f);
    this._halgos = [];
    for (let i = 0; i < f.holes.length; i++) {
      this._halgos.push(new Loop2Algo(f.holes[i], f));
    }
  }

  /**
   * Use Green's theorem to calculate the directed area of the curve loop.
   * Area = ∑​ |loop[i].area()| - ∑​ |hole[i].area()|;
   * @retun {number} 
   */
  area(): number {
    let area = this._balgo.area();
    let algos = this._halgos;
    let count = algos.length;
    for (let i = 0; i < count; i++) {
      area += algos[i].area();
    }
    return area;
  }

  /**
   * directed area > 0? 
   */
  isPositive() {
    return this.area() > 0;
  }

  reverse() {
    this._balgo.reverse();
    this._halgos = this._halgos.reverse();
    this._halgos.forEach((algo) => {
      algo.reverse();
    });
  }

  /**
   * get a point inner the face.
   * @retun {Vector2} 
   */
  getInnerPoint(): Vector2 {
    while (true) {
      let randomInsidePoint = this._balgo.getRandomInsidePoint();
      if (this._halgos.length == 0) {
        return randomInsidePoint;
      }
      let isPointInsideHole = false;
      for (let i = 0.; i < this._halgos.length; i++) {
        let halgo = this._halgos[i];
        if (!halgo.isPointOnBoder(randomInsidePoint, 1e-4, 1e-10)
          && halgo.isPointAtInner(randomInsidePoint, 1e-4, 1e-10)) {
          isPointInsideHole = true;
          break;
        }
      }
      if (!isPointInsideHole) {
        return randomInsidePoint;
      }
    }
  }

  /** 
   * get a point on the border of the face.
   * @retun {Vector2} 
   */
  getRandomBorderPoint(): Vector2 {
    return this._balgo.getRandomBorderPoint();
  }

  /**
   * point at face boder?
   *
   * @param {Face2} [f] - The face.
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointAtBoder(p: Vector2, tol0: number, tol1: number): boolean {
    if (this._balgo.isPointOnBoder(p, tol0, tol1)) {
      return true;
    }
    for (let i = 0; i < this._halgos.length; i++) {
      if (this._halgos[i].isPointOnBoder(p, tol0, tol1)) {
        return true;
      }
    }
    return false;
  }

  /**
   * point at face inner?(inner boder and not inner holes)
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointAtInner(p: Vector2, tol0: number, tol1: number): boolean {
    if (this.isPointAtBoder(p, tol0, tol1)) {
      return false;
    }
    if (this._balgo.isPointAtInner(p, tol0, tol1)) {
      let count = this._halgos.length;
      for (let i = 0; i < count; i++) {
        if (!this._halgos[i].isPointAtInner(p, tol0, tol1)) {
          return false;
        }
      }
      return true;
    }

    return false;
  }
  /**
   * point at face inner?(inner boder and not inner holes)
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointAtOuter(p: Vector2, tol0: number, tol1: number): boolean {
    if (this.isPointAtBoder(p, tol0, tol1)) {
      return false;
    }
    if (this._balgo.isPointAtInner(p, tol0, tol1)) {
      let count = this._halgos.length;
      for (let i = 0; i < count; i++) {
        if (this._halgos[i].isPointAtInner(p, tol0, tol1)) {
          return true;
        }
      }
      return false;
    }

    return true;
  }

  /**
   * point on face? (at boder or at inner)
   *
   * @param {Face2} [e] - The face.
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointOn(p: Vector2, tol0: number, tol1: number): boolean {
    // 在face轮廓线上 或者 在face的外轮看内部，并且在空腔的外部。
    if (this.isPointAtBoder(p, tol0, tol1)) {
      return true;
    }

    if (this.isPointAtInner(p, tol0, tol1)) {
      return true;
    }
    return false;
  }

  get f(): Face2 {
    return this._f;
  }

  get curves(): Curve2Data[] {
    let result: Curve2Data[] = [];
    this._balgo.loop.coedges.forEach((coedge) => {
      for (let i = 0; i < result.length; i++) {
        if (result[i].uuid == coedge.e.curve.uuid) {
          return;
        }
      }
      result.push(coedge.e.curve);
    });
    this._halgos.forEach((hole) => {
      hole.loop.coedges.forEach((coedge) => {
        for (let i = 0; i < result.length; i++) {
          if (result[i].uuid == coedge.e.curve.uuid) {
            return;
          }
        }
        result.push(coedge.e.curve);
      });
    });
    return result;
  }

  /**
   * Returns all Loop algo from the face.
   *
   * @return {[Loop2Algo]} .
   */
  get loops(): Loop2Algo[] {
    let result: Loop2Algo[] = [];
    result.push(this._balgo);
    result.push(...this._halgos);
    return result;
  }

  /**
   * Returns all coedges algo from the face.
   *
   * @return {[Coedge2Algo]} .
   */
  get coedges(): Coedge2Algo[] {
    let result: Coedge2Algo[] = [];
    result.push(...this._balgo.coedges);
    this._halgos.forEach(hole => {
      result.push(...hole.coedges);
    });
    return result;
  }

  /**
   * Returns all edges on curve from the face.
   *
   * @return {[Coedge2Algo]} .
   */
  getCoedgesByCurve(curve: Curve2Data): Coedge2Algo[] {
    let result: Coedge2Algo[] = [];
    for (let i = 0; i < this._balgo.coedges.length; i++) {
      let coedge = this._balgo.coedges[i];
      if (coedge.curve && coedge.curve.dat.uuid == curve.uuid) {
        result.push(coedge);
      }
    }
    for (let i = 0; i < this._halgos.length; i++) {
      let hole = this._halgos[i];
      for (let j = 0; j < hole.coedges.length; j++) {
        let coedge = hole.coedges[j];
        if (coedge.curve && coedge.curve.dat.uuid == curve.uuid) {
          result.push(coedge);
        }
      }
    }
    return result;
  }
}


class Face2Algos {
  private _fs: Face2[];
  private _fas: Face2Algo[];
  constructor(fs: Face2[]) {
    this._fs = fs;
    this._fas = [];
    for (let i = 0; i < fs.length; i++) {
      this._fas.push(new Face2Algo(fs[i]));
    }
  }

  /**
   * Use Green's theorem to calculate the directed area of the curve loop.
   * Area = ∑​ |loop[i].area()| - ∑​ |hole[i].area()|;
   * @retun {number} 
   */
  area(): number {
    let area = 0;
    let algos = this._fas;
    let count = algos.length;
    for (let i = 0; i < count; i++) {
      area += algos[i].area();
    }
    return area;
  }

  /**
   * get a point inner the face.
   * @retun {Vector2} 
   */
  getInnerPoint(): Vector2 {
    let algos = this._fas;
    return algos[Math.floor(0.5 * algos.length)].getInnerPoint();
  }

  /** 
   * get a point on the border of the face.
   * @retun {Vector2} 
   */
  getRandomBorderPoint(): Vector2 {
    let algos = this._fas;
    return algos[Math.floor(0.5 * algos.length)].getRandomBorderPoint();
  }

  /**
   * point at face boder?
   *
   * @param {Face2} [f] - The face.
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointAtBoder(p: Vector2, tol0: number, tol1: number): boolean {
    let algos = this._fas;
    let count = algos.length;
    for (let i = 0; i < count; i++) {
      if (algos[i].isPointAtBoder(p, tol0, tol1)) {
        return true;
      }
    }
    return false;
  }

  /**
   * point at face inner?(inner boder and not inner holes)
   *
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointAtInner(p: Vector2, tol0: number, tol1: number): boolean {
    let algos = this._fas;
    let count = algos.length;
    for (let i = 0; i < count; i++) {
      if (algos[i].isPointAtInner(p, tol0, tol1)) {
        return true;
      }
    }
    return false;
  }

  /**
   * point on face? (at boder or at inner)
   *
   * @param {Face2} [e] - The face.
   * @param {Vector2} [p] - The eoint.
   * @param {number} [tol0] - The tolerance of geometric.
   * @param {number} [tol1] - The tolerance of algebraic.
   */
  isPointOn(p: Vector2, tol0: number, tol1: number): boolean {
    let algos = this._fas;
    let count = algos.length;
    for (let i = 0; i < count; i++) {
      if (algos[i].isPointOn(p, tol0, tol1)) {
        return true;
      }
    }
    return false;
  }

  get fs(): Face2[] {
    return this._fs;
  }
  get fsa(): Face2Algo[] {
    return this._fas;
  }
  get curves(): Curve2Data[] {
    let result: Curve2Data[] = [];
    let algos = this._fas;
    let count = algos.length;
    for (let i = 0; i < count; i++) {
      result.push(...algos[i].curves);
    }
    return result;
  }

  /**
   * Returns all Loop algo from the face.
   *
   * @return {[Loop2Algo]} .
   */
  get loops(): Loop2Algo[] {
    let result: Loop2Algo[] = [];
    let algos = this._fas;
    let count = algos.length;
    for (let i = 0; i < count; i++) {
      result.push(...algos[i].loops);
    }
    return result;
  }

  /**
   * Returns all edges on curve from the face.
   *
   * @return {[Coedge2Algo]} .
   */
  getCoedgesByCurve(curve: Curve2Data): Coedge2Algo[] {
    let result: Coedge2Algo[] = [];
    let algos = this._fas;
    let count = algos.length;
    for (let i = 0; i < count; i++) {
      result.push(...algos[i].getCoedgesByCurve(curve));
    }
    return result;
  }
}
class Brep2Algo {

}

class Digraph2Algo {
  private _g: Digraph2;
  private _algos: Coedge2Algo[];
  constructor(g: Digraph2) {
    this._g = g;
    this._algos = [];
    let algos = this._algos;
    for (let i = 0; g.coedges && i < g.coedges.length; i++) {
      algos.push(new Coedge2Algo(g.coedges[i]));
    }
    this.reflush();
  }
  get coedges(): Coedge2Algo[] {
    return this._algos;
  }
  // reflush ins and outs of Coedge2Algo;
  reflush() {
    let g = this._g;
    let algos = this._algos;
    for (let i = 0; i < algos.length; i++) {
      let curr = algos[i];
      if (curr.c.e) {
        algos.forEach(algo => {
          // 不能自己和自己的兄弟构成循环
          if (curr.c.e.uuid != algo.c.e.uuid) {
            if (algo.v0.uuid == curr.v1.uuid) {
              curr.addOut(algo);
            }
            if (algo.v1.uuid == curr.v0.uuid) {
              curr.addIn(algo);
            }
          }
        });
      }
      else if (curr.c.ei > -1) {
        algos.forEach(algo => {
          // 不能自己和自己的兄弟构成循环
          if (curr.c.ei != algo.c.ei) {
            if (algo.v0.uuid == curr.v1.uuid) {
              curr.addOut(algo);
            }
            if (algo.v1.uuid == curr.v0.uuid) {
              curr.addIn(algo);
            }
          }
        });
      }
    }
  }
  resort(tol0: number) {
    let algos = this._algos;
    let vertices = this._g.vertice2s;
    // 对顶点进行排序。
    vertices.sort((a, b) => {
      if (a.p.pos.x - b.p.pos.x > tol0) {
        return -1;
      }
      if (b.p.pos.x - a.p.pos.x > tol0) {
        return 1;
      }
      if (a.p.pos.y - b.p.pos.y > tol0) {
        return -1;
      }
      if (b.p.pos.y - a.p.pos.y > tol0) {
        return 1;
      }
      return 0;
    });

    // 对有向边进行排序。
    algos.sort((a, b) => {
      // A 比较起点顶点索引
      let av0i = vertices.indexOf(a.v0);
      let bv0i = vertices.indexOf(b.v0);
      if (av0i != bv0i) {
        return av0i - bv0i;
      }
      // B 比较终点顶点索引
      let av1i = vertices.indexOf(a.v1);
      let bv1i = vertices.indexOf(b.v1);
      if (av1i != bv1i) {
        return av1i - bv1i;
      }
      // 再比较起点切线方向
      let tav0 = a.getBeginTangent();
      let tbv0 = b.getBeginTangent();
      let angle = tav0.angleTo(tbv0);
      if (angle != 0) {
        return angle;
      }
      // C 后比较起点前进十分之处切线方向
      let tav_ = a.t(a.u.x + (a.u.y - a.u.x) * 0.1);
      let tbv_ = b.t(b.u.x + (b.u.y - b.u.x) * 0.1);
      let angle_ = tav_.angleTo(tbv_);
      if (angle_ != 0) {
        return angle_;
      }

      // D 比较几何变换矩阵的原点坐标
      let apos = a.curve.dat.trans.pos;
      let bpos = b.curve.dat.trans.pos;
      if (apos.x > bpos.x) {
        return -1;
      }
      if (apos.x < bpos.x) {
        return 1;
      }
      if (apos.y > bpos.y) {
        return -1;
      }
      if (apos.y < bpos.y) {
        return 1;
      }
      // E 比较几何变换矩阵的旋转
      let arot = a.curve.dat.trans.rot;
      let brot = b.curve.dat.trans.rot;
      if (arot > brot) {
        return -1;
      }
      if (arot < brot) {
        return 1;
      }

      // F 比较几何变换矩阵的缩放
      let ascale = a.curve.dat.trans.scale;
      let bscale = b.curve.dat.trans.scale;
      if (ascale.x > bscale.x) {
        return -1;
      }
      if (ascale.x < bscale.x) {
        return 1;
      }
      if (ascale.y > bscale.y) {
        return -1;
      }
      if (ascale.y < bscale.y) {
        return 1;
      }

      return 0;
    });

    // 对有向边出口进行排序。
    algos.forEach(algo => {
      algo.outSort();
    });
  }
  // 删除面积为0的环
  removeZeroAreaEdges(tol0: number): Boolean {
    // 剔除重复的边。
    let isZeroAreaEdges = false;
    let algos = this._algos;
    for (let i = algos.length - 1; i >= 0; i--) {
      let curr = algos[i];
      let ring = curr.getRing();
      if (ring) {
        let area = curr.da() + ring.da();
        if (Math.abs(area) <= 1e-4) {
          algos.splice(i, 1);
          isZeroAreaEdges = true;
        }
      }
    }
    return isZeroAreaEdges;
  }

  getAllLoops(tol0: number): Loop2Algo[] {
    let loops: Loop2Algo[] = [];
    let algos = this._algos;
    let visited: Coedge2Algo[] = [];

    this.resort(tol0);
    for (let i = 0; i < algos.length; i++) {
      let curr = algos[i];
      if (visited.includes(curr)) {
        continue;
      }
      let loop = new Loop2();
      let loopAlgo = new Loop2Algo(loop);
      loop.coedges.push(curr.c);
      loopAlgo.coedges.push(curr);
      visited.push(curr);
      let next = curr.getNext(visited);
      while (next) {
        curr = next;
        loop.coedges.push(curr.c);
        loopAlgo.coedges.push(curr);
        visited.push(curr);
        next = curr.getNext(visited);
      }
      // // 跳过不闭合的环
      // let bp = loopAlgo.coedges[0].getBeginPoint();
      // let ep = loopAlgo.coedges[loopAlgo.coedges.length - 1].getEndPoint();
      // if (bp.distanceTo(ep) > tol0) {
      //   continue;
      // }
      // 跳过不闭合的环
      let bp = loopAlgo.coedges[0].v0;
      let ep = loopAlgo.coedges[loopAlgo.coedges.length - 1].v1;
      if (bp.uuid != ep.uuid) {
        continue;
      }

      // 跳过面积为0的环
      if (Math.abs(loopAlgo.area()) <= tol0) {
        continue;
      }
      loops.push(loopAlgo);
    }
    return loops;
  }

  findVerticeByPoint(p: Vector2, tol0: number): Vertice2 {
    for (let i = 0; i < this._g.vertice2s.length; i++) {
      if (this._g.vertice2s[i].p.pos.distanceTo(p) <= tol0) {
        return this._g.vertice2s[i];
      }
    }
    return null;
  }

  addLoops(loops: Loop2Algo[], tol0: number) {
    loops.forEach((l: Loop2Algo) => {
      l.coedges.forEach((coedge: Coedge2Algo) => {
        if (coedge.c.e.u.x == coedge.c.e.u.y) {
          return;
        }
        this._algos.push(coedge);
        let v0p = coedge.getBeginPoint();
        let v0 = this.findVerticeByPoint(v0p, tol0);
        if (!v0) {
          v0 = new Vertice2();
          v0.p = new Point2Data(v0p);
          this._g.vertice2s.push(v0);
        }
        coedge.v0 = v0;

        let v1p = coedge.getEndPoint();
        let v1 = this.findVerticeByPoint(v1p, tol0);
        if (!v1) {
          v1 = new Vertice2();
          v1.p = new Point2Data(v1p);
          this._g.vertice2s.push(v1);
        }
        coedge.v1 = v1;
      });
    });
    this.reflush();
  }

  addEdges(edges: Edge2[], tol0: number) {
    edges.forEach((edge: Edge2) => {
      let cf = new Coedge2(); cf.e = edge; cf.isForward = true;
      let cb = new Coedge2(); cb.e = edge; cb.isForward = false;
      let cfalgo = new Coedge2Algo(cf);
      let cbalgo = new Coedge2Algo(cb);

      this._algos.push(cfalgo);
      this._algos.push(cbalgo);

      let v0pf = cfalgo.getBeginPoint();
      let v0f = this.findVerticeByPoint(v0pf, tol0);
      if (!v0f) {
        v0f = new Vertice2();
        v0f.p = new Point2Data(v0pf);
        this._g.vertice2s.push(v0f);
      }
      cfalgo.v0 = v0f;

      let v1pf = cfalgo.getEndPoint();
      let v1f = this.findVerticeByPoint(v1pf, tol0);
      if (!v1f) {
        v1f = new Vertice2();
        v1f.p = new Point2Data(v1pf);
        this._g.vertice2s.push(v1f);
      }
      cfalgo.v1 = v1f;


      let v0pb = cbalgo.getBeginPoint();
      let v0b = this.findVerticeByPoint(v0pb, tol0);
      if (!v0b) {
        v0b = new Vertice2();
        v0b.p = new Point2Data(v0pb);
        this._g.vertice2s.push(v0b);
      }
      cbalgo.v0 = v0b;

      let v1pb = cbalgo.getEndPoint();
      let v1b = this.findVerticeByPoint(v1pb, tol0);
      if (!v1b) {
        v1b = new Vertice2();
        v1b.p = new Point2Data(v1pb);
        this._g.vertice2s.push(v1b);
      }
      cbalgo.v1 = v1b;

    });
    this.reflush();
  }
}
export {
  Brep2Algo,
  Digraph2Algo,
  Loop2Algo,
  Coedge2Algo,
  Edge2Algo,
  Face2Algo,
  Face2Algos
}