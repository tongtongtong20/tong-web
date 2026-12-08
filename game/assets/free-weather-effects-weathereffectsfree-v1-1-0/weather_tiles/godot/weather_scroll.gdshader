shader_type canvas_item;

// Seamless rain / snow tile, scrolled at ANY angle and speed. Put it on a ColorRect that covers the view.
// tile:        rain_tile.png or snow_tile.png (alpha = drops, repeat is switched on here).
// direction_deg: where the weather travels on screen. 0 = right, 90 = down (rain falls), 180 = left, 270 = up. Any value works.
// speed:       tiles per second along that direction.
// rect_size:   size of the ColorRect in pixels (set from script: material.set_shader_parameter("rect_size", size)).
// tile_px:     on-screen size of one tile in pixels; 1024 keeps the art 1:1, smaller = finer weather.
// base_deg:    direction the drops travel inside the tile art: rain_tile.png = 101.5, snow_tile.png = 90 (round flakes).
uniform sampler2D tile : repeat_enable, filter_linear_mipmap;
uniform vec4 tint : source_color = vec4(1.0);
uniform float direction_deg = 90.0;
uniform float speed = 0.5;
uniform vec2 rect_size = vec2(1920.0, 1080.0);
uniform float tile_px = 1024.0;
uniform float base_deg = 101.5;
uniform float strength : hint_range(0.0, 2.0) = 1.0;

void fragment() {
	float turn = radians(base_deg - direction_deg);
	mat2 rot = mat2(vec2(cos(turn), sin(turn)), vec2(-sin(turn), cos(turn)));
	vec2 p = rot * (UV * rect_size / tile_px);
	vec2 axis = vec2(cos(radians(base_deg)), sin(radians(base_deg)));
	float a = texture(tile, p - axis * speed * TIME).a;
	COLOR = vec4(tint.rgb, clamp(a * strength, 0.0, 1.0) * tint.a);
}
