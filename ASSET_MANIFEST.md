## Service presentation revision

ReadyOperator and ReadyHandler supply legs and posture during work and approach. Operator and Handler provide upper-body tracks. Existing original GLBs are reused without third-party downloads. Mixer output comes entirely from runtime synthesis.

# Handling and sound

The live audio graph uses resident oscillators, an in-memory two-second noise buffer, filters and short generated transients. There are no external racing clips. Surface particles use an original runtime radial texture and two bounded emitters. A 72-mesh ring recycles local skid marks. Runoff materials reuse the existing track texture inventory.

# Apron rigs

ReadyHandler.glb (7,936 triangles) and ReadyOperator.glb (8,176 triangles) use 13 joints, vertex colours, a separate team fabric material, no image maps and one five-second Ready clip. Blender 4.3.2 export commands are in ANIMATION_SYSTEM.md. Both are temporary project-authored assets.

# Tyre selection images

apps/client/public/tyre-0.png through tyre-4.png are 192 × 192 transparent product previews rendered by tools/blender/tyre_cards.py from AV01-hero.glb. Slots correspond to Soft, Medium, Hard, Intermediate and Full Wet. The in-race tyres remain live GLB assemblies.

# Service assets

|Asset|Source|Triangles|Clip|Materials and optimization|
|---|---|---:|---|---|
|Operator.glb|tools/blender/operator.py|23744|Torque|Original PBR factors, LOD 0, shared|
|Handler.glb|Same script with --handler|23248|Grip|Original PBR factors, LOD 0, shared|
|Trolleys and lamps|packages/game-engine/service.ts|Runtime|Service clock|Original procedural PBR|

Both GLBs have matching JSON metadata in apps/client/public/models. No fabric texture maps, mesh compression or lower-detail character exports yet.

## 2.0 Phase 1

Garage reuses the existing AV–01 mesh and six paint values. No second chassis, team decals, new environment scans or recorded animation clips included.

## 2.0 • Ridge graphics and recovery

Runtime art in packages/game-engine/vehicle.ts adds a two-sided sidepod projection and clear coat to the existing AV–01. The weave uses a single pixel-buffer upload. light.ts adds wheel shadows to the existing contact texture. ridge.ts generates a 1024 × 512 crowd atlas. Both car GLBs are unchanged. New detailed chassis, hands, scanned venue art and animated spectators remain outstanding.

## Phase 2 runtime detail

fleet.ts derives distant geometry from the active AV01 GLB. vehicle.ts adds
swept carbon diffuser fences, wing bridges and pylons under Body on both
budgets. scene.ts extends the straight gantry with truss, catwalk and railing.
No extra downloads or changes to the GLB pivot contract.
