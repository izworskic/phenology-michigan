export default function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }

  // Keep older direct API links working from the same static picture.
  return res.redirect(308, '/bloom-tracker-social.png');
}
