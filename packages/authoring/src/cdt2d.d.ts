// Type declarations for the `cdt2d` package, which ships none.

declare module 'cdt2d' {
  /** Options for the triangulation. */
  interface Cdt2dOptions {
    /** Keep faces inside the constraint loops. Defaults to true. */
    interior?: boolean;
    /** Keep faces outside the constraint loops. Defaults to true. */
    exterior?: boolean;
    /** Make the result Delaunay. Defaults to true. */
    delaunay?: boolean;
  }

  /**
   * Computes a constrained Delaunay triangulation.
   *
   * @param points - Points as x, y pairs. Must not contain duplicates.
   * @param edges - Constraint edges as pairs of point indices. Must not cross.
   * @param options - Which faces to keep.
   * @returns Triangles as triples of point indices.
   */
  function cdt2d(
    points: readonly (readonly [number, number])[],
    edges?: readonly (readonly [number, number])[],
    options?: Cdt2dOptions,
  ): [number, number, number][];

  export = cdt2d;
}
