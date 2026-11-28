import unittest, importlib.util
class MountedControls(unittest.TestCase):
 def test_production_inputs_and_refusal_controls(self):
    self.assertIsNotNone(importlib.util.find_spec('mounted'),'missing mounted runner'); import mounted as m
    city,links,services=m.original();self.assertEqual(len(links),41);self.assertEqual(len(services),7); self.assertEqual(city['place'],'Dubai / United Arab Emirates');self.assertEqual(city['focus'],'Exhibition samples & follow-up')
    names=m.assets(m.pin.PKG/'client');self.assertEqual(len(set(names.values())),4)
    old=m.pin.SOURCE/'.astro-local/c4890da3-071b-4cbc-925c-f8b9d0f41017/package/client'
    with self.assertRaises(ValueError):m.assets(old)
    for wrong in ([*links[:-1],links[0]],links[:-1],list(reversed(links))):
        with self.assertRaises(ValueError):m.equal(wrong,links,'native directory')
    with self.assertRaises(ValueError):m.equal({**city,'href':'/service-areas/toronto/'},city,'native guide')
    with self.assertRaises(ValueError):m.native_target({'url':'chrome-error://chromewebdata/','unreachableUrl':m.pin.ORIGIN+m.DUBAI},m.pin.ORIGIN+m.DUBAI)
    with self.assertRaises(ValueError):m.native_target({'url':m.pin.ORIGIN+'/service-areas/toronto/'},m.pin.ORIGIN+m.DUBAI)
    m.native_target({'url':m.pin.ORIGIN+m.DUBAI},m.pin.ORIGIN+m.DUBAI)
if __name__=='__main__':unittest.main()
