import { Matrix2, Matrix3, Vector2 } from "../../../../math/Math";
import * as MATHJS from 'mathjs';
import type { BigNumber } from 'mathjs';
import { MathUtils } from "../../../../math/MathUtils";
import { Equidistant2Data } from "../../../data/base/curve2/Equidistant2Data";
import { Curve2Algo } from "../Curve2Algo";
import { multiply as mul, add, unaryMinus as un, bignumber as big, subtract as sub, equal, largerEq, divide as div } from 'mathjs';
import { CurveBuilder } from "../../builder/CurveBuilder";

/**
 * 2D equidistant curve algorithm. 
 * 等距线，线上每点是原始曲线上点沿法向移动d距离。
 * C(u) = (x(u),y(u))
 * Rm = (0,-1,
 *       1, 0)
 * N(u) = Rm C'(u) / ||C'(u)||
 * Rd(u) = C(u) + dN(u)
 * Rd'(u) = C'(u) + dN'(u)
 * Rd"(u) = C"(u) + dN"(u)
 */
class Equidistant2Algo extends Curve2Algo {
  /**
   * The data struct of this 2D arc algorithm.
   *
   * @type {Equidistant2Data}
   */
  protected _dat: Equidistant2Data;
  public get dat(): Equidistant2Data {
    return this._dat;
  }
  public set dat(dat: Equidistant2Data) {
    this._dat = dat;
    this._cAlgo = CurveBuilder.Algorithm2ByData(dat.c);
  }
  protected _cAlgo: Curve2Algo;
  /**
   * Constructs a 2D arc algorithm.
   *
   * @param {Curve2Data} [dat=Equidistant2Data] - The data struct of this 2D arc algorithm.
   */
  constructor(dat = new Equidistant2Data()) {
    super(dat);
    this.dat = dat;
  }
  /**
   * the P(poinit) function return a position at u parameter.
   * @param {number} [u ∈ [0,a]] - the u parameter of curve.
   * @retun {Vector2}
   */
  p(u: number): Vector2 {
    return this.d(u, 0);
  }

  /**
   * the U function return u parameter at a position .
   * @param {Vector2} [point] - the point on curve.
   * @retun {number}
   */
  u(point: Vector2): number {
    let v = point.clone();
    v.applyMatrix3(this.dat.trans.makeLocalMatrix().invert());
    return this._cAlgo.u(v);
  }

  /**
   * the D(derivative) function return r-order derivative vector at u parameter.
   * @param {number} [u ∈ [0,a]] - the u parameter of curve.
   * @param {number} [r ∈ [0,1,2...]] - r-order.
   * @retun {Vector2}
   */
  override d(u: number, r: number = 0): Vector2 {
    if (r == 0) {
      let n = this._cAlgo.n(u);
      let m = this.dat.trans.makeLocalMatrix();
      let p = this._cAlgo.p(u);
      let ret = p.add(n.multiplyScalar(this.dat.d));
      ret.applyMatrix3(m);
      return ret;
    }

    let Rm = new Matrix2();
    Rm.set(
      0, -1,
      1, 0
    );
    let dr = this._cAlgo.d(u, r);
    let drl = dr.length();
    let dr2 = this._cAlgo.d(u, r + 1);
    let T = dr2.clone().divideScalar(drl);
    T.applyMatrix2(Rm).multiplyScalar(this._dat.d);
    let ret = dr.clone().add(T);
    ret.applyMatrix2(this.dat.trans.makeLinearMatrix());
    return ret;
  }

  /**
   * the G(general) function return the value of the general equation for the curve.
   * if point on curve then the return value is zero.
   * @param {Vector2} [point] - the point baout curve. 
   * @retun {number}
   */
  g(point: Vector2): number {
    let v = point.clone();
    v.applyMatrix3(this.dat.trans.makeLocalMatrix().invert());
    let u = this._cAlgo.u(v);
    let p = this._cAlgo.p(u);
    let n = this._cAlgo.n(u);
    v.sub(p);
    let d = v.dot(n);
    return d - this._dat.d;
  }

  /**
   *  the green's function return the directed area from u0 to u1 parameter.
   * I = 0.5 * ∫(x dy - y dx) = 0.5 * ∫(x y' - y x') du
   * Green's formula integral in standard formula:0.5 * abΔθ
   * @param {number} [u0 ∈ [0,a]] - the u0 parameter of curve.
   * @param {number} [u1 ∈ [0,a]] - the u1 parameter of curve.* 
   * @retun {number} 
   */
  green(u0: number, u1: number): number {
    return this._cAlgo.green(u0, u1);
  }
}

export { Equidistant2Algo };