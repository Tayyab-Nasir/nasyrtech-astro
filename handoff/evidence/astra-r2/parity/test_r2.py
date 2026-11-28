"""Cross-check actual public hero, alternate visual rows, JSON-LD and the isolated write/network gates."""
import unittest
from pathlib import Path
from freeze import DIST,HERE,PROJECT
from parity import extract
from representations import ld_semantics
from verify import fields_diff
from scope import guard
from local_http import safe_target
class R2(unittest.TestCase):
    def test_original_visual_vs_a11y(self):
        d=extract((DIST/'index.html').read_text(encoding='utf8')); h=next(x for x in d['visible_headings'] if x['tag']=='h1'); self.assertEqual(h['visible'],'Big ideas. Built to matter.');self.assertEqual(h['aria_label'],'Big ideas. Built to matter, inspire, connect and perform.');self.assertTrue(d['animated_words']);self.assertTrue(all(x['first_row']==x['second_row']==x['sr'] for x in d['animated_words']));self.assertIn('Motion inspiration: Skiper UI',str(d['credit_labels']))
    def test_visual_decorative_only_mutation(self):
        p=(DIST/'index.html').read_text(encoding='utf8');before=extract(p);after=extract(p.replace('<span>T</span><span>T</span>','<span>X</span><span>T</span>',1));fs={x['field'] for x in fields_diff('/',before,after)}; self.assertTrue({'visible_copy','verbatim_body_text','animated_words'}<=fs);self.assertNotIn('copy',fs)
    def test_unordered_jsonld_vs_ordered_lists(self):
        a=[{'@type':'Thing','sameAs':['a','b']},{'@type':'WebPage','name':'X'}];b=[{'name':'X','@type':'WebPage'},{'sameAs':['b','a'],'@type':'Thing'}];self.assertEqual(ld_semantics(a),ld_semantics(b));self.assertNotEqual(ld_semantics([{'@list':['b','a']}]),ld_semantics([{'@list':['a','b']}]));self.assertNotEqual(ld_semantics([{'@type':'@json','@value':[1,2]}]),ld_semantics([{'@type':'@json','@value':[2,1]}]))
    def test_verbatim_preserves_space_and_case(self):
        a=extract('<html><body><p>A  B.</p></body></html>');b=extract('<html><body><p>A B.</p></body></html>');self.assertEqual(a['visible_copy'],b['visible_copy']);self.assertNotEqual(a['verbatim_body_text'],b['verbatim_body_text'])
    def test_schema_graph_equivalence_and_literal_types(self):
        term='https://schema.org';a={'@context':term,'@type':'Organization','name':'Studio','sameAs':['a','b']};b={'@context':term,'@type':'WebPage','name':'Home'};wrapped={'@context':term,'@graph':[{'@type':'WebPage','name':'Home'},{'@type':['Organization'],'sameAs':{'@set':['b','a']},'name':'Studio'}]}
        self.assertEqual(fields_diff('/',{'jsonld':[a,b]},{'jsonld':[wrapped]}),[])
        def d(v):return {'jsonld':[{'@context':term,'v':v}]}
        self.assertTrue(fields_diff('/',d(True),d(1)));self.assertTrue(fields_diff('/',d({'@list':[1,2]}),d({'@list':[2,1]})));self.assertTrue(fields_diff('/',d('1'),d(1)))
    def test_write_guard_without_touching_source(self):
        for p in [PROJECT/'evidence/parity/verify.py',DIST/'index.html',PROJECT/'site/DESIGN.md',HERE/'../outside.json']:
            with self.assertRaises(PermissionError):guard(p)
        guard(HERE/'reports/guard-unit.json')
    def test_no_private_or_offsite_requests(self):
        for uri in ['//example.invalid/','/a/%2e%2e/api/z','/assistant-inbox/rows','/api/assistant/inbox']:
            with self.assertRaises(ValueError):safe_target(uri)
if __name__=='__main__':unittest.main(verbosity=2)
