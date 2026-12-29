import * as THREE from 'three';
import { Edge2, Face2, Loop2 } from '../geometry/data/brep/Brep2';
import type { Edge3, Face3 } from '../geometry/data/brep/Brep3';
import { CurveBuilder } from '../geometry/algorithm/builder/CurveBuilder';
import { MathUtils, PI, PI_2, PI_6 } from '..//math/MathUtils';
import { Brep2Builder } from '../geometry/algorithm/builder/Brep2Builder';
import { Line2Data } from '../geometry/data/base/curve2/Line2Data';
import { Line3Data } from '../geometry/data/base/curve3/Line3Data';
import { Brep3Builder } from '../geometry/algorithm/builder/Brep3Builder';
import { Global } from '../core/Global';
import type { UserData } from './UserData';
import { Digraph2Algo, Face2Algo } from '../geometry/algorithm/brep/Brep2Algo';
import { Vector2 } from '../math/Math';
import type { Curve2Algo } from '../geometry/algorithm/base/Curve2Algo';

/**
 * brep mesh builder.
 *
 */
class BrepMeshBuilder {

  /**
   * re build mesh WireframeGeometry.
   *
   * @param {THREE.Line} [mesh] - The segment of edge2 object.
   */
  private static SegmentDetail(segment: number): number {
    if (segment > 1) {
      if (Global.scene.detail > 0) {
        segment *= Global.scene.detail;
      }
      if (Global.scene.detail < 0) {
        segment /= -Global.scene.detail;
      }
      segment = Math.round(segment);
      if (segment < 1) {
        segment = 1;
      }
    }
    return segment;
  }

  /**
   * build mesh vertices.
   *
   * @param {Curve2Algo} [algor] - The segment of edge2 object.
   * @param {Vector2} [ur] - u range.
   * @param {number} [segment] - The segment of edge2 object.
   * @param {Array<number>} [vertices] - The vertices of out.
   * @param {boolean} [isLink] - The last point is linked.
   * @param {boolean} [isLineSegments] - The type of line segments.
   *  
   */
  private static BuildCurveVertices(algor: Curve2Algo, ur: Vector2, segment: number, vertices: Array<number>, isLink: boolean = true, isLineSegments: boolean = true): void {
    let step = (ur.y - ur.x) / segment;
    if (isLink || isLineSegments) {
      segment = segment - 1;
    }
    // buffer is line segments.
    if (isLineSegments) {
      for (let u = ur.x, i = 0; i <= segment; u += step, i++) {
        let p = algor.p(u);
        vertices.push(p.x);
        vertices.push(p.y);
        vertices.push(0);
        let nu = u + step;
        let np = algor.p(nu);
        vertices.push(np.x);
        vertices.push(np.y);
        vertices.push(0);
        if (!Global.isShowCoedgeDirection) continue;
        if (i != segment) continue;
        if (step > 0) {
          let nt = algor.t(nu);
          let l = -0.2;
          nt.multiplyScalar(l);
          let arrowl = nt.clone();
          arrowl.rotateAround(new Vector2, -PI_6);
          let arrowr = nt.clone();
          arrowr.rotateAround(new Vector2, +PI_6);

          vertices.push(np.x);
          vertices.push(np.y);
          vertices.push(0);
          vertices.push(np.x + arrowl.x);
          vertices.push(np.y + arrowl.y);
          vertices.push(0);

          vertices.push(np.x);
          vertices.push(np.y);
          vertices.push(0);
          vertices.push(np.x + arrowr.x);
          vertices.push(np.y + arrowr.y);
          vertices.push(0);
        }
        if (step < 0) {
          let nt = algor.t(u);
          let l = 0.2;
          nt.multiplyScalar(l);
          let arrowl = nt.clone();
          arrowl.rotateAround(new Vector2, -PI_6);
          let arrowr = nt.clone();
          arrowr.rotateAround(new Vector2, +PI_6);

          vertices.push(np.x);
          vertices.push(np.y);
          vertices.push(0);
          vertices.push(np.x + arrowl.x);
          vertices.push(np.y + arrowl.y);
          vertices.push(0);

          vertices.push(np.x);
          vertices.push(np.y);
          vertices.push(0);
          vertices.push(np.x + arrowr.x);
          vertices.push(np.y + arrowr.y);
          vertices.push(0);
        }
      }
    }
    // buffer is line.
    else {
      for (let u = ur.x, i = 0; i <= segment; u += step, i++) {
        let p = algor.p(u);
        let nu = u + step;
        vertices.push(p.x);
        vertices.push(p.y);
        vertices.push(0);
        if (!Global.isShowCoedgeDirection) continue;
        if (i != segment) continue;
        let np = algor.p(u + step);
        if (step > 0) {
          let nt = algor.t(nu);
          let l = -0.2;
          nt.multiplyScalar(l);
          let arrowl = nt.clone();
          arrowl.rotateAround(new Vector2, -PI_6);
          let arrowr = nt.clone();
          arrowr.rotateAround(new Vector2, +PI_6);

          vertices.push(np.x);
          vertices.push(np.y);
          vertices.push(0);

          vertices.push(np.x + arrowl.x);
          vertices.push(np.y + arrowl.y);
          vertices.push(0);

          vertices.push(np.x);
          vertices.push(np.y);
          vertices.push(0);

          vertices.push(np.x + arrowr.x);
          vertices.push(np.y + arrowr.y);
          vertices.push(0);
        }
        if (step < 0) {
          let nt = algor.t(u);
          let l = 0.2;
          nt.multiplyScalar(l);
          let arrowl = nt.clone();
          arrowl.rotateAround(new Vector2, -PI_6);
          let arrowr = nt.clone();
          arrowr.rotateAround(new Vector2, +PI_6);

          vertices.push(np.x + arrowl.x);
          vertices.push(np.y + arrowl.y);
          vertices.push(0);

          vertices.push(np.x);
          vertices.push(np.y);
          vertices.push(0);

          vertices.push(np.x + arrowr.x);
          vertices.push(np.y + arrowr.y);
          vertices.push(0);

          vertices.push(np.x);
          vertices.push(np.y);
          vertices.push(0);
        }
      }
    }
  }

  /**
   * build mesh vertices.
   *
   * @param {Loop2} [loop] - The segment of edge2 object.
   * @param {number} [segment] - The segment of edge2 object.
   * @param {Array<THREE.Vector2>} [points] - The points of out.
   * @param {Array<number>} [vertices] - The vertices of out.
   * @param {boolean} [isDrawBoder] - is draw border.
   *  
   */
  private static BuildLoopVertices(loop: Loop2, segment: number, points: Array<THREE.Vector2>, vertices: Array<number>, isDrawBoder: boolean = true) {
    for (let i = 0; i < loop.coedges.length; i++) {
      let coedge = loop.coedges[i];
      let edge = coedge.e;
      let curve = edge.curve;
      let edgeSegment = segment;
      if (edgeSegment == undefined) {
        if (curve instanceof Line2Data) {
          edgeSegment = Global.isShowCoedgeDirection ? 1 : 1;
        } else {
          edgeSegment = Math.ceil(MathUtils.clamp(Brep2Builder.Length(curve, edge.u, 1, 512), 64, 512));
        }
      }
      edgeSegment = BrepMeshBuilder.SegmentDetail(edgeSegment);

      let algor = CurveBuilder.Algorithm2ByData(curve);
      let ub = edge.u.x;
      let ue = edge.u.y;
      if (!coedge.isForward) {
        [ub, ue] = [ue, ub];
      }
      let step = (ue - ub) / edgeSegment;
      for (let u = ub, j = 0; j < edgeSegment; u += step, j++) {
        let p = algor.p(u);
        points.push(new THREE.Vector2(p.x, p.y));
      }
      if (isDrawBoder) {
        BrepMeshBuilder.BuildCurveVertices(algor, new Vector2(ub, ue), edgeSegment, vertices, false, true);
      }
    }
  }

  /**
   * re build mesh WireframeGeometry.
   *
   * @param {THREE.Line} [mesh] - The segment of edge2 object.
   * @param {number} [scale] - 2,3,4... || -2,-3,-4
   */
  static ReDetialBuildEdge2sMesh(userData: UserData, mesh: THREE.Mesh | THREE.Line): void {
    let original = userData.original;
    if (original instanceof Edge2) {
      BrepMeshBuilder.BuildEdge2Mesh(original, userData.color, null, 0, mesh as THREE.Line);
    }
    else if (original instanceof Face2) {
      BrepMeshBuilder.BuildFace2Mesh(original, userData.color, null, true, mesh as THREE.Mesh);
    }
    else if (original instanceof Array) {
      if (original[0] instanceof Edge2) {
        let edges = original as Edge2[];
        BrepMeshBuilder.BuildEdge2sMesh(edges, userData.color, null, 0, mesh as THREE.Line);
      }
      else if (original[0] instanceof Face2) {
        let faces = original as Face2[];
        BrepMeshBuilder.BuildFace2sMesh(faces, userData.color, null, true, mesh as THREE.Mesh);
      }
    }
  }


  /**
   * build edge2 mesh WireframeGeometry.
   *
   * @param {Edge2} [edge] - The edge2 object.
   * @param {number} [color] - The color of edge2 object.
   * @param {number} [segment] - The segment of edge2 object.
   */
  static BuildDigraph2Mesh(g: Digraph2Algo, color: number, segment?: number, mesh: THREE.LineSegments = null): THREE.LineSegments {
    let vertices = new Array<number>;
    let edges = g.coedges;
    for (let i = 0; i < edges.length; i++) {
      let edge = edges[i];
      if (segment == undefined) {
        if (edge.curve.dat instanceof Line2Data) {
          segment = Global.isShowCoedgeDirection ? 1 : 1;
        } else {
          segment = Math.ceil(MathUtils.clamp(Brep2Builder.Length(edge.curve.dat, edge.u, 1, 512), 64, 512));
        }
      }
      segment = BrepMeshBuilder.SegmentDetail(segment);

      let algor = edge.curve;
      BrepMeshBuilder.BuildCurveVertices(algor, edge.u, segment, vertices, true, true);
    }

    if (mesh) {
      let buff = mesh.geometry;
      buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      buff.setDrawRange(0, vertices.length / 3);
      return mesh;
    } else {
      let buff = new THREE.BufferGeometry();
      buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      const materialline = new THREE.MeshBasicMaterial({ color: color });
      let ret = new THREE.LineSegments(buff, materialline);
      ret.frustumCulled = false;
      return ret;
    }
  }
  /**
   * build edge2 mesh WireframeGeometry.
   *
   * @param {Edge2} [edge] - The edge2 object.
   * @param {number} [color] - The color of edge2 object.
   * @param {number} [segment] - The segment of edge2 object.
   * @param {number} [sub] - The sub type of edge2 object.
   */
  static BuildEdge2sMesh(edges: Edge2[], color: number, segment?: number, sub: number = 0, mesh: THREE.Line = null): THREE.Line {
    let vertices = new Array<number>;
    for (let i = 0; i < edges.length; i++) {
      let edge = edges[i];
      if (segment == undefined) {
        if (edge.curve instanceof Line2Data) {
          segment = Global.isShowCoedgeDirection ? 1 : 1;
        } else {
          segment = Math.ceil(MathUtils.clamp(Brep2Builder.Length(edge.curve, edge.u, 1, 512), 64, 512));
        }
      }
      segment = BrepMeshBuilder.SegmentDetail(segment);

      let algor = CurveBuilder.Algorithm2ByData(edge.curve, sub);
      BrepMeshBuilder.BuildCurveVertices(algor, edge.u, segment, vertices, true, true);
    }

    if (mesh) {
      let buff = mesh.geometry;
      buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      buff.setDrawRange(0, vertices.length / 3);
      return mesh;
    } else {
      let buff = new THREE.BufferGeometry();
      buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      const materialline = new THREE.MeshBasicMaterial({ color: color });
      let ret = new THREE.LineSegments(buff, materialline);
      ret.frustumCulled = false;
      return ret;
    }
  }
  /**
   * build edge2 mesh WireframeGeometry.
   *
   * @param {Edge2} [edge] - The edge2 object.
   * @param {number} [color] - The color of edge2 object.
   * @param {number} [segment] - The segment of edge2 object.
   * @param {number} [sub] - The sub type of edge2 object.
   */
  static BuildEdge2Mesh(edge: Edge2, color: number, segment?: number, sub: number = 0, mesh: THREE.Line = null): THREE.Line {
    if (segment == undefined) {
      if (edge.curve instanceof Line2Data) {
        segment = Global.isShowCoedgeDirection ? 1 : 1;
      } else {
        let l = Brep2Builder.Length(edge.curve, edge.u, 1, 1024);
        segment = Math.ceil(MathUtils.clamp(l, 64, 1024));
      }
    }
    segment = BrepMeshBuilder.SegmentDetail(segment);

    let algor = CurveBuilder.Algorithm2ByData(edge.curve, sub);
    let vertices = new Array<number>;
    BrepMeshBuilder.BuildCurveVertices(algor, edge.u, segment, vertices, false, true);

    if (mesh) {
      let buff = mesh.geometry;
      buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      buff.setDrawRange(0, vertices.length / 3);
      return mesh;
    } else {
      let buff = new THREE.BufferGeometry();
      buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      const materialline = new THREE.MeshBasicMaterial({ color: color });
      let ret = new THREE.LineSegments(buff, materialline);
      ret.frustumCulled = false;
      return ret;
    }
  }

  /**
   * build edge2 tangent WireframeGeometry.
   *
   * @param {Edge2} [edge] - The edge2 object.
   */
  static BuildEdge2Tangents(edge: Edge2, color: number, segment?: number): THREE.LineSegments {
    if (segment == undefined) {
      if (edge.curve instanceof Line2Data) {
        segment = 1;
      } else {
        segment = Math.ceil(MathUtils.clamp(Brep2Builder.Length(edge.curve, edge.u, 1, 512), 32, 512));
      }
    }
    let algor = CurveBuilder.Algorithm2ByData(edge.curve);
    let step = (edge.u.y - edge.u.x) / segment;
    let vertices = new Array<number>;
    // let indices = Array<number>();
    for (let i = edge.u.x, index = 0; index <= segment; i += step, index++) {
      let p = algor.p(i);
      let t = algor.t(i);
      vertices.push(p.x);
      vertices.push(p.y);
      vertices.push(0);
      vertices.push(p.x + t.x);
      vertices.push(p.y + t.y);
      vertices.push(0);
      // indices.push(index);
      // indices.push(index++);
    }
    let buff = new THREE.BufferGeometry()
    // buff.setIndex(indices);
    buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

    const materialline = new THREE.MeshBasicMaterial({ color: color });
    let ret = new THREE.LineSegments(buff, materialline);
    ret.frustumCulled = false;
    return ret;
  }

  /**
   * build edge2 derivative WireframeGeometry.
   *
   * @param {Edge2} [edge] - The edge2 object.
   */
  static BuildEdge2Derivatives(edge: Edge2, color: number, segment?: number): THREE.LineSegments {
    if (segment == undefined) {
      if (edge.curve instanceof Line2Data) {
        segment = 1;
      } else {
        segment = Math.ceil(MathUtils.clamp(Brep2Builder.Length(edge.curve, edge.u, 1, 512), 32, 512));
      }
    }

    let algor = CurveBuilder.Algorithm2ByData(edge.curve);
    let step = (edge.u.y - edge.u.x) / segment;
    let vertices = new Array<number>;
    // let indices = Array<number>();
    for (let i = edge.u.x, index = 0; index <= segment; i += step, index++) {
      let p = algor.p(i);
      let t = algor.d(i, 1);
      if (index == segment) {
        t.multiplyScalar(-1);
      }
      vertices.push(p.x);
      vertices.push(p.y);
      vertices.push(0);
      vertices.push(p.x + t.x);
      vertices.push(p.y + t.y);
      vertices.push(0);
      // indices.push(index);
      // indices.push(index++);
    }
    let buff = new THREE.BufferGeometry()
    // buff.setIndex(indices);
    buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

    const materialline = new THREE.MeshBasicMaterial({ color: color });
    let ret = new THREE.LineSegments(buff, materialline);
    ret.frustumCulled = false;
    return ret;
  }

  /**
   * build edge3 mesh WireframeGeometry.
   *
   * @param {Edge3} [edge] - The edge2 object.
   */
  static BuildEdge3Mesh(edge: Edge3, color: number, segment?: number, mesh: THREE.Line = null): THREE.Line {
    if (segment == undefined) {
      if (edge.curve instanceof Line2Data) {
        segment = 1;
      } else {
        segment = Math.ceil(MathUtils.clamp(Brep3Builder.Length(edge, 1), 32, 512));
      }
    }
    segment = BrepMeshBuilder.SegmentDetail(segment);

    let algor = CurveBuilder.Algorithm3ByData(edge.curve);
    let step = (edge.u.y - edge.u.x) / segment;
    let vertices = new Array<number>;
    for (let i = edge.u.x, index = 0; index <= segment; i += step, index++) {
      let p = algor.p(i);
      vertices.push(p.x);
      vertices.push(p.y);
      vertices.push(0);
    }
    if (mesh) {
      let buff = mesh.geometry;
      buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      buff.setDrawRange(0, vertices.length / 3);
      return mesh;
    } else {
      let buff = new THREE.BufferGeometry();
      buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      const materialline = new THREE.MeshBasicMaterial({ color: color });
      let ret = new THREE.Line(buff, materialline);
      ret.frustumCulled = false;
      return ret;
    }
  }

  /**
   * build edge3 tangent WireframeGeometry.
   *
   * @param {Edge2} [edge] - The edge3 object.
   */
  static BuildEdge3Tangents(edge: Edge3, color: number, segment?: number): THREE.LineSegments {
    if (segment == undefined) {
      if (edge.curve instanceof Line3Data) {
        segment = 1;
      } else {
        segment = Math.ceil(MathUtils.clamp(Brep3Builder.Length(edge, 1), 32, 512));
      }
    }

    let algor = CurveBuilder.Algorithm3ByData(edge.curve);
    let step = (edge.u.y - edge.u.x) / segment;
    let vertices = new Array<number>;
    // let indices = Array<number>();
    for (let i = edge.u.x, index = 0; index <= segment; i += step, index++) {
      let p = algor.p(i);
      let t = algor.t(i);
      vertices.push(p.x);
      vertices.push(p.y);
      vertices.push(p.z);
      vertices.push(p.x + t.x);
      vertices.push(p.y + t.y);
      vertices.push(p.z + t.z);
      // indices.push(index);
      // indices.push(index++);
    }
    let buff = new THREE.BufferGeometry()
    // buff.setIndex(indices);
    buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

    const materialline = new THREE.MeshBasicMaterial({ color: color });
    let ret = new THREE.LineSegments(buff, materialline);
    ret.frustumCulled = false;
    return ret;
  }
  /**
   * build edge3 derivative WireframeGeometry.
   *
   * @param {Edge3} [edge] - The edge3 object.
   */
  static BuildEdge3Derivatives(edge: Edge3, color: number, segment?: number): THREE.LineSegments {
    if (segment == undefined) {
      if (edge.curve instanceof Line3Data) {
        segment = 1;
      } else {
        segment = Math.ceil(MathUtils.clamp(Brep3Builder.Length(edge, 1), 32, 512));
      }
    }

    let algor = CurveBuilder.Algorithm3ByData(edge.curve);
    let step = (edge.u.y - edge.u.x) / segment;
    let vertices = new Array<number>;
    // let indices = Array<number>();
    for (let i = edge.u.x, index = 0; index <= segment; i += step, index++) {
      let p = algor.p(i);
      let t = algor.d(i, 1);
      if (index == segment) {
        t.multiplyScalar(-1);
      }
      vertices.push(p.x);
      vertices.push(p.y);
      vertices.push(0);
      vertices.push(p.x + t.x);
      vertices.push(p.y + t.y);
      vertices.push(0);
      // indices.push(index);
      // indices.push(index++);
    }
    let buff = new THREE.BufferGeometry()
    // buff.setIndex(indices);
    buff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

    const materialline = new THREE.MeshBasicMaterial({ color: color });
    let ret = new THREE.LineSegments(buff, materialline);
    ret.userData.original = edge;
    ret.frustumCulled = false;
    return ret;
  }
  /**
   * build face2 mesh BufferGeometry.
   *
   * @param {Face2} [face] - The face2 object.
   */
  static BuildFace2Mesh(face: Face2, color: number, segment?: number, isDrawBoder: boolean = true, mesh: THREE.Mesh = null): THREE.Mesh {
    let points = new Array<THREE.Vector2>();
    let holes = new Array<THREE.Path>();
    let vertices = new Array<number>;
    BrepMeshBuilder.BuildLoopVertices(face.border, segment, points, vertices, isDrawBoder);
    face.holes.forEach(hole => {
      let holePoints = new Array<THREE.Vector2>();
      BrepMeshBuilder.BuildLoopVertices(hole, segment, holePoints, vertices, isDrawBoder);
      holes.push(new THREE.Path(holePoints));
    });
    let shape = new THREE.Shape(points);
    shape.holes = holes;

    // 组装面域缓冲
    const material = new THREE.MeshBasicMaterial({ color: color, opacity: 0.25, transparent: true });
    let buff = new THREE.ShapeGeometry(shape);
    let ret: THREE.Mesh;
    if (mesh) {
      ret = mesh;
      ret.geometry = buff;
    } else {
      ret = new THREE.Mesh(buff, material);
      ret.frustumCulled = false;
    }

    // 组装边界线缓冲
    if (isDrawBoder) {
      let lines: THREE.Line[] = [];
      for (let i = 0; i < ret.children.length; i++) {
        if (ret.children[i] instanceof THREE.Line) {
          let line = ret.children[i] as THREE.Line;
          lines.push(line);
        }
      }
      let lineIndex = 0;
      let borderbuff = new THREE.BufferGeometry()
      borderbuff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      const materialline = new THREE.MeshBasicMaterial({ color: color });
      if (lineIndex < lines.length) {
        let borderMesh = lines[lineIndex];
        borderMesh.geometry = borderbuff;
        borderMesh.frustumCulled = false;
        lineIndex++;
      } else {
        let borderMesh = new THREE.LineSegments(borderbuff, materialline);
        borderMesh.frustumCulled = false;
        ret.children.push(borderMesh);
      }
    }
    return ret;
  }

  /**
   * build face2 mesh BufferGeometry.
   *
   * @param {Face2} [face] - The face2 object.
   */
  static BuildFace2sMesh(faces: Face2[], color: number, segment?: number, isDrawBoder: boolean = true, mesh: THREE.Mesh = null): THREE.Mesh {
    let pointss = new Array<Array<THREE.Vector2>>();
    let holess = new Array<Array<THREE.Path>>();
    let vertices = new Array<number>;
    let shapes: THREE.Shape[] = [];
    for (let i = 0; i < faces.length; i++) {
      let points = new Array<THREE.Vector2>();
      let holes = new Array<THREE.Path>();
      let face = faces[i];
      BrepMeshBuilder.BuildLoopVertices(face.border, segment, points, vertices, isDrawBoder);
      face.holes.forEach(hole => {
        let holePoints = new Array<THREE.Vector2>();
        BrepMeshBuilder.BuildLoopVertices(hole, segment, holePoints, vertices, isDrawBoder);
        holes.push(new THREE.Path(holePoints));
      });
      pointss.push(points);
      holess.push(holes);
      let shape = new THREE.Shape(points);
      shape.holes = holes;
      shapes.push(shape)
    }

    // 组装面域缓冲
    const material = new THREE.MeshBasicMaterial({ color: color, opacity: 0.25, transparent: true });
    let buff = new THREE.ShapeGeometry(shapes);
    let ret: THREE.Mesh;
    if (mesh) {
      ret = mesh;
      ret.geometry = buff;
    } else {
      ret = new THREE.Mesh(buff, material);
      ret.frustumCulled = false;
    }

    // 组装边界线缓冲
    if (isDrawBoder) {
      let lines: THREE.Line[] = [];
      for (let i = 0; i < ret.children.length; i++) {
        if (ret.children[i] instanceof THREE.Line) {
          let line = ret.children[i] as THREE.Line;
          lines.push(line);
        }
      }
      let lineIndex = 0;
      let borderbuff = new THREE.BufferGeometry()
      borderbuff.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      const materialline = new THREE.MeshBasicMaterial({ color: color });
      if (lineIndex < lines.length) {
        let borderMesh = lines[lineIndex];
        borderMesh.geometry = borderbuff;
        borderMesh.frustumCulled = false;
        lineIndex++;
      } else {
        let borderMesh = new THREE.LineSegments(borderbuff, materialline);
        borderMesh.frustumCulled = false;
        ret.children.push(borderMesh);
      }
    }
    return ret;
  }

  /**
   * build face3 mesh BufferGeometry.
   *
   * @param {Face3} [face] - The face3 object.
   */
  static BuildFace3Mesh(face: Face3): THREE.BufferGeometry {
    debugger;
    return null;
  }

}

export { BrepMeshBuilder };