"""Controls for the diagnostic decision, not modelled evidence of the app."""
import copy, unittest
try:
    from entry_score import assess
except ModuleNotFoundError:
    def assess(_): raise AssertionError('entry comparison does not exist yet')

def visit(reset=False):
    frames=[]
    for k,t in zip(('pre','0','250','500'),(-6,8,264,511)):
        reset_now=reset and t>20
        frames.append(dict(mark=k,dt=t,top=72 if t>=0 else 5945,y=5873 if t>=0 else 0,on=True,selected='Customer support',title='Customer support',viewport=[390,844,2],visible=t>=0,detailY=0,apex=[140,465],rings=[dict(node=i+1+(3 if reset_now else 0),start=3200 if reset_now else 40,clock=5+t if reset_now else 3150+t,angle=45,style='orbit-turn',direction='reverse' if i==1 else 'normal',state='running',duration=14000) for i in range(3)]))
    return dict(cue=3202,frames=frames,changes=[])

def cohort(reset=False): return {k:visit(reset and k.endswith('scratch')) for k in ('1-reference','1-scratch','2-reference','2-scratch')}
class TestEntry(unittest.TestCase):
    def test_matching_controls_are_not_a_release(self):
        r=assess(cohort());self.assertEqual(r['outcome'],'no-candidate-only-restart-observed');self.assertIsNone(r['uiApproval'])
    def test_reset_only_on_candidate_both_pairs(self): self.assertEqual(assess(cohort(True))['outcome'],'repeatable-candidate-only-ring-restart')
    def test_one_sample_or_asymmetric_missing_clock_is_not_acceptance(self):
        c=cohort(True);c['2-scratch']['frames'][2]['rings'][1]['clock']=None;self.assertEqual(assess(c)['outcome'],'unmatched')
    def test_late_marker_or_different_selection_refused(self):
        for key,val in (('dt',360),('selected','Something else'),('top',88)):
            c=cohort();c['1-scratch']['frames'][2][key]=val;self.assertEqual(assess(c)['outcome'],'unmatched')
    def test_one_reset_not_repeatable(self):
        c=cohort();c['1-scratch']=visit(True); self.assertEqual(assess(c)['outcome'],'mixed-restart-evidence')
    def test_missing_visit_and_different_navigation_cue_refused(self):
        c=cohort();del c['2-reference'];self.assertEqual(assess(c)['outcome'],'unmatched');c=cohort();c['2-reference']['cue']=3800;self.assertEqual(assess(c)['outcome'],'unmatched')
    def test_clock_restart_on_same_node_is_visible(self):
        c=cohort(True)
        for key in ('1-scratch','2-scratch'):
            for frame in c[key]['frames']:
                for n,ring in enumerate(frame['rings']):ring['node']=n+1
        self.assertEqual(assess(c)['outcome'],'repeatable-candidate-only-ring-restart')
    def test_equal_early_late_marks_but_transient_restart_recorded(self):
        c=cohort()
        for key in ('1-scratch','2-scratch'):c[key]['changes']=[dict(dt=80,oldNode=1,newNode=4,oldStart=40,newStart=3230,oldClock=3170,newClock=16)]
        self.assertEqual(assess(c)['outcome'],'repeatable-candidate-only-ring-restart')
if __name__=='__main__':unittest.main()
