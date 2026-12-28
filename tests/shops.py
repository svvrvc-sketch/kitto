"""Check retired storefront routes on a running Next server."""
import sys
from urllib.request import urlopen
from urllib.error import HTTPError

base = 'http://localhost:' + str(int(sys.argv[1]))
for path in ['/shops', '/shops/seller', '/seller']:
    try:
        urlopen(base + path)
    except HTTPError as error:
        assert error.code == 404, error
    else:
        raise AssertionError(path)
print('PASS retired storefront routes')
