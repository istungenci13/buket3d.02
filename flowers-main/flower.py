"""
LILIUM ORIENTALIS (STARGAZER LILY)
Procedural Botanical Simulation
Episode 01: Something beautiful gets compiled. 🌷
"""

import math
import turtle


def main():
    screen = turtle.Screen()
    screen.setup(width=820, height=880)
    screen.title("Lilium Orientalis 🌷 | Something Beautiful Gets Compiled")
    screen.bgcolor("#080a10")
    screen.tracer(0)

    pen = turtle.Turtle(visible=False)
    pen.speed(0)

    def draw_glowing_backdrop():
        pen.penup()
        for r in range(260, 40, -25):
            alpha_color = "#180c18" if r > 180 else "#2a0f24" if r > 100 else "#3d1234"
            pen.goto(0, -r + 40)
            pen.pencolor(alpha_color)
            pen.fillcolor(alpha_color)
            pen.pendown()
            pen.begin_fill()
            pen.circle(r)
            pen.end_fill()
            pen.penup()

    def draw_sparkle(x, y, size, color="#ffb3c6"):
        pen.penup()
        pen.goto(x - size, y)
        pen.pencolor(color)
        pen.pensize(2)
        pen.pendown()
        pen.goto(x + size, y)
        pen.penup()
        pen.goto(x, y - size)
        pen.pendown()
        pen.goto(x, y + size)
        pen.penup()

    def draw_leaf(x, y, length, angle_deg, bend_left=True):
        pen.penup()
        pen.goto(x, y)
        pen.setheading(angle_deg)
        pen.pencolor("#133010")
        pen.fillcolor("#25521e")
        pen.pensize(1)
        pen.pendown()
        pen.begin_fill()

        turn = 1.2 if bend_left else -1.2
        for _ in range(35):
            pen.forward(length / 35.0)
            pen.left(turn)

        pen.left(130 if bend_left else -130)

        for _ in range(35):
            pen.forward(length / 35.0 * 0.98)
            pen.right(turn * 0.7)

        pen.end_fill()
        pen.penup()

    def draw_stems():
        pen.penup()
        pen.goto(0, -380)
        pen.setheading(92)
        pen.pencolor("#1d3d19")
        pen.pensize(9)
        pen.pendown()

        for step in range(50):
            pen.forward(9)
            pen.left(0.18 * math.sin(step * 0.12))

        pen.penup()

        pen.pensize(5)
        pen.goto(5, 40)
        pen.setheading(145)
        pen.pendown()
        pen.circle(90, 45)
        pen.penup()

        pen.goto(-3, -110)
        pen.setheading(160)
        pen.pendown()
        pen.circle(110, 40)
        pen.penup()

        pen.goto(8, -20)
        pen.setheading(25)
        pen.pendown()
        pen.circle(-100, 45)
        pen.penup()

    def draw_lily_petal(cx, cy, length, base_deg, is_inner=True, t=1.0):
        width_scale = 1.0 if is_inner else 0.8
        max_half_width = 24 * width_scale

        left_points = []
        right_points = []

        steps = 28
        for i in range(steps + 1):
            u = i / steps
            dist = length * u * t
            half_w = max_half_width * (math.sin(math.pi * u) ** 0.7) * (1.0 + 0.25 * (1.0 - u))

            wave = 3.5 * math.sin(u * math.pi * 5) * (u ** 1.2)
            half_w += wave

            rad = math.radians(base_deg)
            nx = -math.sin(rad)
            ny = math.cos(rad)

            px = cx + math.cos(rad) * dist
            py = cy + math.sin(rad) * dist

            left_points.append((px + nx * half_w, py + ny * half_w))
            right_points.append((px - nx * half_w, py - ny * half_w))

        pen.penup()
        pen.goto(left_points[0])
        pen.pencolor("#fff0f5")
        pen.fillcolor("#ffffff")
        pen.pensize(1)
        pen.pendown()
        pen.begin_fill()

        for pt in left_points[1:]:
            pen.goto(pt)
        for pt in reversed(right_points):
            pen.goto(pt)
        pen.goto(left_points[0])
        pen.end_fill()
        pen.penup()

        pen.goto(cx, cy)
        pen.pencolor("#d81b60")
        pen.fillcolor("#e91e63")
        pen.pendown()
        pen.begin_fill()

        blush_left = []
        blush_right = []
        for i in range(int(steps * 0.85)):
            u = i / steps
            dist = length * u * t
            half_w = (max_half_width * 0.42) * (math.sin(math.pi * u) ** 0.8)
            rad = math.radians(base_deg)
            nx = -math.sin(rad)
            ny = math.cos(rad)
            px = cx + math.cos(rad) * dist
            py = cy + math.sin(rad) * dist
            blush_left.append((px + nx * half_w, py + ny * half_w))
            blush_right.append((px - nx * half_w, py - ny * half_w))

        for pt in blush_left:
            pen.goto(pt)
        for pt in reversed(blush_right):
            pen.goto(pt)
        pen.goto(cx, cy)
        pen.end_fill()
        pen.penup()

        pen.pencolor("#7cb342")
        pen.fillcolor("#8bc34a")
        pen.pendown()
        pen.begin_fill()
        rad = math.radians(base_deg)
        fx = cx + math.cos(rad) * (length * 0.22)
        fy = cy + math.sin(rad) * (length * 0.22)
        pen.goto(fx, fy)
        pen.goto(cx, cy)
        pen.end_fill()
        pen.penup()

        pen.pencolor("#540822")
        rad = math.radians(base_deg)
        nx = -math.sin(rad)
        ny = math.cos(rad)
        for d in range(8, int(steps * 0.75), 2):
            u = d / steps
            dist = length * u * t
            px = cx + math.cos(rad) * dist
            py = cy + math.sin(rad) * dist
            for offset in (-0.5, 0.5):
                ox = px + nx * (offset * 10 * math.sin(math.pi * u))
                oy = py + ny * (offset * 10 * math.sin(math.pi * u))
                pen.goto(ox, oy)
                pen.dot(3, "#540822")

    def draw_flower(cx, cy, scale=1.0, tilt=0, t=1.0):
        angles = [0, 60, 120, 180, 240, 300]
        for idx in (1, 3, 5):
            draw_lily_petal(cx, cy, 115 * scale, angles[idx] + tilt, is_inner=False, t=t)
        for idx in (0, 2, 4):
            draw_lily_petal(cx, cy, 122 * scale, angles[idx] + tilt, is_inner=True, t=t)

        for s in range(6):
            s_ang = math.radians(s * 60 + 30 + tilt)
            fx = cx + math.cos(s_ang) * 58 * scale
            fy = cy + math.sin(s_ang) * 58 * scale

            pen.penup()
            pen.goto(cx, cy)
            pen.pencolor("#dcedc8")
            pen.pensize(2)
            pen.pendown()
            pen.goto(fx, fy)
            pen.penup()

            pen.goto(fx, fy)
            pen.pencolor("#8d2816")
            pen.pensize(5)
            pen.pendown()
            anther_dx = -math.sin(s_ang) * 11
            anther_dy = math.cos(s_ang) * 11
            pen.goto(fx - anther_dx, fy - anther_dy)
            pen.goto(fx + anther_dx, fy + anther_dy)
            pen.penup()

        p_ang = math.radians(75 + tilt)
        px = cx + math.cos(p_ang) * 72 * scale
        py = cy + math.sin(p_ang) * 72 * scale
        pen.goto(cx, cy)
        pen.pencolor("#9ccc65")
        pen.pensize(3)
        pen.pendown()
        pen.goto(px, py)
        pen.penup()
        pen.goto(px, py)
        pen.dot(7, "#33691e")

    def draw_bud(cx, cy):
        pen.penup()
        pen.goto(cx, cy)
        pen.setheading(95)
        pen.pencolor("#33691e")
        pen.fillcolor("#558b2f")
        pen.pensize(1)
        pen.pendown()
        pen.begin_fill()
        pen.circle(42, 60)
        pen.goto(cx - 3, cy + 62)
        pen.circle(42, 60)
        pen.goto(cx, cy)
        pen.end_fill()
        pen.penup()
        pen.goto(cx - 2, cy + 45)
        pen.dot(14, "#e91e63")

    # Render Scene
    draw_glowing_backdrop()

    draw_leaf(-8, -260, 160, 155, bend_left=True)
    draw_leaf(8, -220, 165, 25, bend_left=False)
    draw_leaf(-8, -140, 150, 160, bend_left=True)
    draw_leaf(8, -90, 150, 20, bend_left=False)
    draw_leaf(-6, -10, 130, 150, bend_left=True)
    draw_leaf(6, 60, 125, 25, bend_left=False)
    draw_leaf(-5, 140, 100, 140, bend_left=True)

    draw_stems()

    # 3 Centered Lilies
    draw_flower(cx=-65, cy=105, scale=0.96, tilt=-15, t=1.0)
    draw_flower(cx=-75, cy=-95, scale=1.02, tilt=10, t=1.0)
    draw_flower(cx=105, cy=10, scale=0.94, tilt=35, t=1.0)
    draw_bud(-8, 205)

    spores = [
        (-180, 160, 4), (190, 130, 5), (-140, -180, 3), (160, -140, 4),
        (-220, 20, 3), (210, -50, 4), (0, 260, 5), (-80, 240, 3)
    ]
    for sx, sy, sz in spores:
        draw_sparkle(sx, sy, sz)

    # Top Header
    pen.goto(0, 360)
    pen.pencolor("#f5d78e")
    pen.write("Something beautiful gets compiled. 🌷", align="center", font=("Georgia", 16, "italic"))

    pen.goto(0, 332)
    pen.pencolor("#a0a5b5")
    pen.write("L I L I U M   O R I E N T A L I S", align="center", font=("Arial", 10, "bold"))

    pen.goto(0, 314)
    pen.pencolor("#636b80")
    pen.write("EPISODE 01 • PROCEDURAL STARGAZER LILY", align="center", font=("Arial", 8, "normal"))

    screen.update()

    try:
        turtle.mainloop()
    except Exception:
        pass


if __name__ == "__main__":
    main()
