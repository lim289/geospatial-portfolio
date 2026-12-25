import unittest,json,csv,math
from pathlib import Path
P=Path(__file__).resolve().parent
class Verify(unittest.TestCase):
 def test_fixtures(self):
  plots=json.loads((P/'plots.js').read_text().split('=',1)[1].strip().rstrip(';'))
  self.assertEqual(len(plots),3)
  self.assertEqual(sum(len(p['trees']) for p in plots),67)
  for p in plots:
   self.assertEqual(p['totalRecords'],len(p['trees']))
   self.assertEqual(len({t['id'] for t in p['trees']}),len(p['trees']))
   for t in p['trees']:
    self.assertEqual(set(t),{'id','x','y','h','d','c','b'})
    self.assertTrue(0<=t['x']<=50 and 0<=t['y']<=24)
    self.assertTrue(t['h']>0 and t['d']>0)
 def test_matrix(self):
  with (P/'confusion.csv').open() as f:
   m=[[int(v) for v in r[1:]] for r in list(csv.reader(f))[1:]]
  self.assertEqual([sum(r) for r in m],[80]*5)
  n=sum(map(sum,m)); diag=sum(m[i][i] for i in range(5))
  self.assertEqual(n,400);self.assertEqual(diag,321)
  overall=diag/n; expected=sum(sum(m[i])*sum(r[i] for r in m) for i in range(5))/n**2
  self.assertAlmostEqual(overall,.8025)
  self.assertAlmostEqual((overall-expected)/(1-expected),.753125)
if __name__=='__main__':unittest.main()
