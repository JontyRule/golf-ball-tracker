# Deployment Guide - Golf Ball Tracker PWA

## Option 1: GitHub Pages (Easiest - Free & HTTPS)

### Setup:

1. **Create GitHub repository:**
   ```bash
   cd /Users/jontyrule/putt_app/app
   git init
   git add .
   git commit -m "Initial commit - Golf Ball Tracker PWA"
   ```

2. **Create repo on GitHub.com:**
   - Go to github.com and create new repository
   - Name it: `golf-ball-tracker`
   - Don't initialize with README

3. **Push to GitHub:**
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/golf-ball-tracker.git
   git branch -M main
   git push -u origin main
   ```

4. **Enable GitHub Pages:**
   - Go to repo Settings → Pages
   - Source: Deploy from branch
   - Branch: main / root
   - Click Save

5. **Access your app:**
   - URL: `https://YOUR_USERNAME.github.io/golf-ball-tracker/`
   - Works on any device with internet!

---

## Option 2: Netlify (Easy - Free & Fast)

### Setup:

1. **Install Netlify CLI:**
   ```bash
   npm install -g netlify-cli
   ```

2. **Deploy:**
   ```bash
   cd /Users/jontyrule/putt_app/app
   netlify deploy
   ```

3. **Follow prompts:**
   - Login to Netlify
   - Create new site
   - Deploy directory: `.` (current)

4. **Production deploy:**
   ```bash
   netlify deploy --prod
   ```

Your app is now live with HTTPS!

---

## Option 3: Vercel (Similar to Netlify)

### Setup:

1. **Install Vercel CLI:**
   ```bash
   npm install -g vercel
   ```

2. **Deploy:**
   ```bash
   cd /Users/jontyrule/putt_app/app
   vercel
   ```

3. **Follow prompts and deploy!**

---

## Option 4: Local Network Only (What you have now)

**Pros:**
- No internet required
- Completely private
- Free

**Cons:**
- Only works on same WiFi
- Need to run server script
- HTTP only (HTTPS harder)

**Current setup:**
```bash
cd /Users/jontyrule/putt_app/app
./server.sh
```

---

## Enabling HTTPS for Local Development

Camera APIs require HTTPS (except localhost). For local network access:

### Option A: ngrok (Easiest)

1. **Install ngrok:**
   ```bash
   brew install ngrok
   ```

2. **Run server:**
   ```bash
   cd /Users/jontyrule/putt_app/app
   python3 -m http.server 8000
   ```

3. **In another terminal:**
   ```bash
   ngrok http 8000
   ```

4. **Use the HTTPS URL** shown by ngrok on your phone!

### Option B: Self-signed certificate

1. **Generate certificate:**
   ```bash
   openssl req -x509 -newkey rsa:4096 -nodes \
     -keyout key.pem -out cert.pem -days 365 \
     -subj "/CN=localhost"
   ```

2. **Create HTTPS server:**
   ```python
   # https_server.py
   import http.server
   import ssl
   
   server_address = ('0.0.0.0', 8443)
   httpd = http.server.HTTPServer(server_address, http.server.SimpleHTTPRequestHandler)
   httpd.socket = ssl.wrap_socket(httpd.socket,
                                   server_side=True,
                                   certfile='cert.pem',
                                   keyfile='key.pem',
                                   ssl_version=ssl.PROTOCOL_TLS)
   print("Server running on https://0.0.0.0:8443")
   httpd.serve_forever()
   ```

3. **Run it:**
   ```bash
   python3 https_server.py
   ```

4. **Access via `https://YOUR_IP:8443`**
   - You'll need to accept the self-signed certificate warning

---

## Recommended: Deploy to Web

**Best option: GitHub Pages**
- ✅ Free
- ✅ HTTPS automatic
- ✅ Fast CDN
- ✅ Easy updates (just push)
- ✅ Works anywhere

Once deployed, you can:
- Access from any device
- No server to run
- Share with friends
- Always available

---

## Testing Checklist

Before deploying, test:

- [ ] Camera access works
- [ ] ROI drawing works
- [ ] Ball detection works
- [ ] Calibration works
- [ ] Target setting works
- [ ] Tracking works
- [ ] Statistics update
- [ ] Pause/Resume works
- [ ] Save stats works
- [ ] Install as PWA works

---

## Performance Tips

For deployed version:

1. **Optimize OpenCV loading:**
   - Host opencv.js locally instead of CDN
   - Use compressed version

2. **Add Service Worker** for true offline:
   ```javascript
   // sw.js
   self.addEventListener('install', (e) => {
     e.waitUntil(
       caches.open('golf-tracker-v1').then((cache) => {
         return cache.addAll([
           '/',
           '/index.html',
           '/styles.css',
           '/tracker.js',
           '/manifest.json'
         ]);
       })
     );
   });
   ```

3. **Compress images** (icons) for faster loading

---

## Security Notes

- Camera permission is only granted to HTTPS sites (or localhost)
- PWA requires HTTPS for installation
- No data is sent to servers (fully client-side)
- Stats are saved locally only

---

Good luck with your deployment! 🚀
