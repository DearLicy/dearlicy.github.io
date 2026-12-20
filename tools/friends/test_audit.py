from unittest import TestCase
from audit import observe, targets
from metadata import from_issue


class FriendAuditTest(TestCase):
    def test_prefilled_github_draft_same_schema(self):
        self.assertEqual(from_issue({'title': '[友链] 网站申请',
            'body': '### 网站地址\n\nhttps://example.com/blog/\n'}),'https://example.com/blog/')

    def test_review_is_not_removal(self):
        item = ('https://example.com/', 'Example')
        def timeout(_):
            raise TimeoutError()
        self.assertEqual(observe(item,timeout)['status'],'review')
        self.assertEqual(observe(item,lambda url: (url,{'content-type':'text/html; charset=utf-8'},b''))['status'],'ok')
        self.assertEqual(observe(item,lambda url: ('https://other.example.com/',{'content-type':'text/html'},b''))['status'],'review')
        self.assertEqual(observe(item,lambda url: (url,{'content-type':'image/png'},b''))['status'],'review')

    def test_only_listed_https_and_no_duplicate_probes(self):
        rows = [{'link_list': [{'link':'https://example.com','name':'A'},
                       {'link':'https://example.com/','name':'B'},
                       {'link':'http://example.com','name':'C'}]}]
        self.assertEqual(targets(rows),[('https://example.com/','A')])
