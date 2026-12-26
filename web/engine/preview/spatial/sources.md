# Spatial previews

Both examples run locally in the browser. The island is an original procedural scene. The landscape and portrait fallback stills in `public/lab/spatial/` show that same scene from its preset cameras. The wall viewer relights an existing matched pair of textures.

The diffuse and OpenGL normal textures are by Dimitrios Savva, released under [CC0 by Poly Haven](https://polyhaven.com/license).

- [Brick Wall 02](https://polyhaven.com/a/brick_wall_02) provides `brick-diff.jpg` and `brick-nor_gl.jpg` at 1024 × 1024.
- [Seaside Rock](https://polyhaven.com/a/seaside_rock) provides `rock-diff.jpg` and `rock-nor_gl.jpg` at 512 × 512.

JPEGs are re-encoded from the 1K source maps, retaining 4:4:4 chroma for the normal data. No third-party requests are made by these previews at runtime.
