"""Transfer the FBX dark variant's original PNGs into the animated Night Sky GLB.

Run from any directory with Python 3. Only embedded screen images change; mesh,
UV, rig, animation, and material data are retained and checked byte for byte.
"""

import copy
import json
from pathlib import Path
import struct


ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / 'public/models/night-sky.glb'
TEXTURES = ROOT / 'assets/iphone-duo-fbx-source'
WALLPAPERS = {
    # The FBX inner map is a light desert image despite its NightSky prefix.
    # Both displays use the actual dark mountain/starfield wallpaper.
    'C_NS_Screen_Inner': 'NightSky_Outer_OLED_BaseColor.png',
    'C_NS_Screen_Outer': 'NightSky_Outer_OLED_BaseColor.png',
}


def unpack(data):
    magic, version, length = struct.unpack_from('<III', data)
    assert magic == 0x46546C67 and version == 2 and length == len(data)
    json_length, json_type = struct.unpack_from('<II', data, 12)
    assert json_type == 0x4E4F534A
    document = json.loads(data[20:20 + json_length])
    binary_length, binary_type = struct.unpack_from('<II', data, 20 + json_length)
    assert binary_type == 0x004E4942
    binary = data[28 + json_length:28 + json_length + binary_length]
    return document, binary


def view_data(document, binary, index):
    view = document['bufferViews'][index]
    assert view.get('buffer', 0) == 0
    start = view.get('byteOffset', 0)
    return binary[start:start + view['byteLength']]


original, binary = unpack(TARGET.read_bytes())
document = copy.deepcopy(original)
replacements = {}
found = set()
for material in document['materials']:
    name = material.get('name')
    if name not in WALLPAPERS:
        continue
    texture = document['textures'][material['emissiveTexture']['index']]
    image = document['images'][texture['source']]
    filename = WALLPAPERS[name]
    png = (TEXTURES / filename).read_bytes()
    assert png[:8] == b'\x89PNG\r\n\x1a\n'
    assert struct.unpack_from('>II', png, 16) == (2048, 2048)
    replacements[image['bufferView']] = png
    image.update(name=filename, mimeType='image/png')
    texture['name'] = filename
    found.add(name)
assert found == set(WALLPAPERS), 'Both screen materials must be replaced'
assert len(replacements) == 2, 'Screen images must have separate buffer views'

# Repack buffer views, dropping the old JPEG payloads rather than retaining
# orphaned images. The buffer-local accessor offsets and strides stay intact.
new_binary = bytearray()
for index, view in enumerate(document['bufferViews']):
    new_binary.extend(b'\x00' * (-len(new_binary) % 4))
    data = replacements.get(index)
    if data is None:
        data = view_data(original, binary, index)
    view.update(byteOffset=len(new_binary), byteLength=len(data))
    new_binary.extend(data)
document['buffers'][0]['byteLength'] = len(new_binary)
new_binary.extend(b'\x00' * (-len(new_binary) % 4))
new_json = json.dumps(document, ensure_ascii=False, separators=(',', ':')).encode()
new_json += b' ' * (-len(new_json) % 4)
output = (
    struct.pack('<III', 0x46546C67, 2, 28 + len(new_json) + len(new_binary))
    + struct.pack('<II', len(new_json), 0x4E4F534A) + new_json
    + struct.pack('<II', len(new_binary), 0x004E4942) + new_binary
)

verified, verified_binary = unpack(output)
for field in ['accessors', 'meshes', 'nodes', 'skins', 'animations', 'materials', 'samplers']:
    assert verified.get(field) == original.get(field), f'{field} changed'
for index in range(len(original['bufferViews'])):
    expected = replacements.get(index, view_data(original, binary, index))
    assert view_data(verified, verified_binary, index) == expected
for material in verified['materials']:
    if material.get('name') in WALLPAPERS:
        texture = verified['textures'][material['emissiveTexture']['index']]
        image = verified['images'][texture['source']]
        assert image['mimeType'] == 'image/png'
        assert view_data(verified, verified_binary, image['bufferView']) == (TEXTURES / WALLPAPERS[material['name']]).read_bytes()

temporary = TARGET.with_suffix('.glb.tmp')
temporary.write_bytes(output)
temporary.replace(TARGET)
print(f'{TARGET.relative_to(ROOT)}: {len(output):,} bytes')
print('Dark 2048x2048 FBX wallpaper embedded on both screens; geometry, UVs, rig, animation, and screen material settings verified unchanged.')
