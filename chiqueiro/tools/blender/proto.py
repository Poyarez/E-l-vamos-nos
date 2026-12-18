# Protótipo: porquinho chibi em Blender (bpy headless), sombreado toon + contorno de tinta (casco invertido).
import bpy, math, sys
from mathutils import Vector
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/tmp/pig.png'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, rgb, rough=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value = (*rgb, 1)
    s2r = nt.nodes.new('ShaderNodeShaderToRGB')
    ramp = nt.nodes.new('ShaderNodeValToRGB'); r = ramp.color_ramp; r.interpolation = 'CONSTANT'
    r.elements[0].position = 0.0; r.elements[0].color = (*[c * 0.55 for c in rgb], 1)
    r.elements[1].position = 0.18; r.elements[1].color = (*rgb, 1)
    e = r.elements.new(0.75); e.color = (*[min(1, c * 1.18 + 0.05) for c in rgb], 1)
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(d.outputs[0], s2r.inputs[0]); nt.links.new(s2r.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], o.inputs[0])
    return m

INK = bpy.data.materials.new('ink'); INK.use_nodes = True; INK.use_backface_culling = True
n = INK.node_tree; n.nodes.clear(); oo = n.nodes.new('ShaderNodeOutputMaterial'); ee = n.nodes.new('ShaderNodeEmission')
ee.inputs[0].default_value = (0.05, 0.035, 0.06, 1); n.links.new(ee.outputs[0], oo.inputs[0])

def outline(o, t=0.035):
    pass  # contorno vem do Freestyle

def blob(name, loc, scale, m, rot=(0, 0, 0), seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = scale
    bpy.ops.object.shade_smooth(); o.data.materials.append(m); outline(o); return o

def cyl(name, loc, r, h, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; bpy.ops.object.shade_smooth(); o.data.materials.append(m); outline(o); return o

PINK = mat('pele', (1.0, 0.62, 0.70)); SNOUT = mat('focinho', (0.98, 0.48, 0.58)); DARK = mat('olho', (0.08, 0.05, 0.08))
WHITE = mat('brilho', (1, 1, 1)); BLUSH = mat('bochecha', (1.0, 0.38, 0.45)); STEEL = mat('aco', (0.62, 0.68, 0.78)); LEATHER = mat('couro', (0.55, 0.33, 0.2)); RED = mat('tecido', (0.73, 0.25, 0.22)); GOLD = mat('ouro', (0.95, 0.72, 0.3))

# corpo chibi: cabeça grande, barriguinha, pernas curtas
body = blob('corpo', (0, 0, 0.62), (0.42, 0.38, 0.44), PINK)
belly = blob('peito', (0, -0.05, 0.6), (0.45, 0.41, 0.4), RED)  # túnica
head = blob('cabeca', (0, -0.02, 1.25), (0.56, 0.5, 0.5), PINK)
snout = cyl('focinho', (0, -0.47, 1.17), 0.17, 0.14, SNOUT, rot=(math.radians(90), 0, 0)); snout.scale = (1.25, 1, 1)
for x in (-0.06, 0.06): blob('narina', (x, -0.545, 1.17), (0.035, 0.02, 0.05), DARK, seg=12)
for x in (-0.19, 0.19):
    blob('olho', (x, -0.4, 1.34), (0.065, 0.04, 0.085), DARK, seg=16)
    blob('brilho', (x + 0.02, -0.435, 1.37), (0.022, 0.01, 0.022), WHITE, seg=8)
    blob('bochecha', (x * 1.55, -0.37, 1.12), (0.08, 0.03, 0.05), BLUSH, seg=12)
for s in (-1, 1):  # orelhas
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.16, depth=0.26, location=(s * 0.3, 0.02, 1.65), rotation=(math.radians(-15), math.radians(s * 25), 0))
    e = bpy.context.object; e.scale = (1, 0.55, 1); bpy.ops.object.shade_smooth(); e.data.materials.append(PINK); outline(e)
    cyl('perna', (s * 0.18, 0, 0.16), 0.11, 0.3, PINK)
    blob('casco', (s * 0.18, -0.03, 0.03), (0.13, 0.15, 0.07), DARK, seg=16)
    blob('braco', (s * 0.47, -0.02, 0.68), (0.1, 0.1, 0.17), PINK, seg=16)
# elmo + espada (prova de equipamento)
helm = blob('elmo', (0, 0.06, 1.62), (0.5, 0.47, 0.26), STEEL)
cyl('aba', (0, 0.04, 1.56), 0.5, 0.05, STEEL)
blob('pluma', (0, 0.1, 1.9), (0.06, 0.2, 0.12), RED, seg=16)
cyl('lamina', (0.58, -0.12, 0.95), 0.045, 0.75, STEEL, rot=(0, math.radians(-15), 0)).scale = (1.6, 0.4, 1)
cyl('guarda', (0.52, -0.12, 0.6), 0.04, 0.32, GOLD, rot=(0, math.radians(75), 0))
cyl('cabo', (0.49, -0.12, 0.5), 0.035, 0.16, LEATHER, rot=(0, math.radians(-15), 0))

# luz e câmera 3/4 de cima (como o jogo)
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), 0, math.radians(-35))); bpy.context.object.data.energy = 3
bpy.ops.object.camera_add(location=(1.6, -6, 3.0)); cam = bpy.context.object
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.6; sc.camera = cam
bpy.ops.object.empty_add(location=(0, 0, 0.9)); tgt = bpy.context.object
c = cam.constraints.new('TRACK_TO'); c.target = tgt
sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 256
sc.world = bpy.data.worlds.new('w'); sc.view_settings.view_transform = 'Standard'
sc.render.use_freestyle = True; sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 2.2
ls = sc.view_layers[0].freestyle_settings.linesets[0]; ls.select_by_visibility = True; ls.select_crease = False
if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new('tinta')
ls.linestyle.color = (0.07, 0.05, 0.08); ls.linestyle.thickness = 2.2
try: sc.eevee.taa_render_samples = 32
except Exception: pass
sc.render.filepath = out
try:
    bpy.ops.render.render(write_still=True); print('OK', sc.render.engine)
except Exception as ex:
    print('EEVEE falhou', ex); sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.device = 'CPU'
    bpy.ops.render.render(write_still=True); print('OK cycles')
