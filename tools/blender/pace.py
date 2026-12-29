# Reuse the project's longitudinal loft and material exporter.
from pathlib import Path
source=Path(__file__).with_name('av01.py').read_text()
exec(source.split('def design(low):')[0])
def design(low):
    global group
    group='Chassis'
    hull('Machined',[(-2.28,.53,.78,.26),(-2.15,.55,.95,.35),(-1.45,.54,.989,.415),(-.6,.51,.912,.361),(.55,.497,.917,.368),(1.37,.47,.96,.396),(2.05,.45,.91,.236),(2.3,.41,.71,.185)],.43)
    hull('Glaze',[(-1.87,.86,.803,.043),(-1.04,1.02,.778,.204),(-.65,1.055,.74,.29),(.12,1.063,.728,.264),(.96,.82,.81,.043)],.56)
    hull('Carbon',[(-1.02,1.223,.44,.023),(-.65,1.32,.592,.044),(.1,1.3,.6,.047),(.23,1.277,.53,.028)],.55)
    hull('Carbon',[(-2.31,.2,.9,.054),(-1,.2,.979,.058),(1.7,.18,.99,.048),(2.38,.17,.83,.025)],.44)
    hull('Carbon',[(2.28,.41,.61,.134),(2.315,.39,.585,.125)],.56)
    hull('Carbon',[(-2.24,1.035,.96,.025),(-2.01,1.012,.94,.022)],.45)
    for side in [-1,1]:
        link('Carbon',(side*.63,.802,-2.1),(side*.63,1.024,-2.1),.034)
        link('Machined',(side*.81,.82,.92),(side*.53,1.298,.13),.04)
        link('Carbon',(side*.84,.81,-.55),(side*.654,1.29,-.57),.053)
        link('Oxide',(side*.944,.56,-.93),(side*.935,.65,.93),.04)
        hull('Carbon',[(.47,.925,.105,.045,.95),(.63,.925,.11,.05,.935)],.56,side)
        hull('Signal',[(-2.302,.689,.37,.037,.421),(-2.255,.692,.37,.045,.427)],.5,side)
        hull('Ice',[(2.026,.613,.127,.058,.758),(2.255,.564,.169,.039,.64)],.51,side)
        group='Beacon'+str(side)
        hull('Amber',[(-.39,1.406,.318,.063,.34),(-.19,1.406,.318,.061,.34)],.42,side)
        for z in [-1.43,1.4]:
            group='Axle'+str(side)+str(z>0)
            x=side*.908
            rim('Rubber',x,.354,z,[(-.146,.206),(-.146,.322),(-.118,.354),(.118,.354),(.146,.322),(.146,.206)],cap=True)
            rim('Carbon',x,.354,z,[(side*.146,.226),(side*.15,.226)],cap=True)
            for a in angles(9):
                link('Machined',(x+side*.16,.354,z),(x+side*.16,.354+.21*cos(a),z+.21*sin(a)),.014)
        group='Chassis'
exec(('for low in [True]:'+source.split('for low in [False,True]:')[1]).replace("out/filename","out/'Pace.glb'").replace("out/'manifest.json'","out/'pace.json'").replace("name=filename","name='Pace.glb'").replace("tools/blender/av01.py","tools/blender/pace.py").replace('Runtime weave, paint and telemetry','PBR factors').replace('Hub, Wheel, Wet, Slick, Flap, Driver and Yoke nodes, runtime transforms','Axle spin and alternating roof lights'))
