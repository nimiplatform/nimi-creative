"""Two cast-vinyl leaves on a short flexible stem."""

from math import pi, cos, sin


def grow(mat, cylinder, line, obj, Vector):
    leaf = mat("Fresh green", (0.051, 0.58, 0.011), 0.275, 0, 0.09)
    sun = mat("Spring", (0.158, 0.79, 0.013), 0.26, 0, 0.13)
    joint = mat("Dark green", (0.012, 0.19, 0.031), 0.35)
    seat = mat("Collar", (0.58, 0.53, 0.48), 0.34)
    x, y = 0.17, -0.32
    for r, d, h, m in [(0.202, 0.06, 1.71, seat), (0.154, 0.049, 1.748, joint)]:
        cylinder((x, y, h), r, d, m, 0.021, "z")
    line(
        [(x, y, 1.71), (0.178, -0.31, 1.92), (0.108, -0.321, 2.14)],
        0.066,
        leaf,
        "Stem",
        True,
    )
    for side in (-1, 1):
        verts = []
        faces = []

        def center(t):
            if side > 0:
                return Vector(
                    (
                        0.11 + 0.97 * t,
                        -0.32 + 0.31 * t,
                        2.07 + 0.50 * t + 0.196 * sin(t * pi),
                    )
                )
            return Vector(
                (
                    0.12 - 0.78 * t,
                    -0.32 - 0.45 * t,
                    2.09 + 0.31 * t + 0.223 * sin(t * pi),
                )
            )

        front = Vector((0.12, -0.89, 0.6))
        n = 48
        for i in range(61):
            t = i / 60
            c = center(t)
            tangent = (center(t + 0.002) - center(t - 0.002)).normalized()
            a = front.cross(tangent).normalized()
            b = tangent.cross(a)
            r = (0.001 + sin(t * pi) ** 0.55) * (0.72 + t * 0.49)
            for j in range(n):
                u = j * 2 * pi / n
                verts.append(
                    c
                    + a * (0.303 * r * cos(u))
                    + b * (0.155 * r * sin(u) + 0.052 * r * cos(u) ** 2)
                )
                k = i * n + j
                q = i * n + (j + 1) % n
                if i:
                    faces.append((k - n, q - n, q, k))
        obj("Leaf blade", verts, faces, leaf if side < 0 else sun)
