# Golf Ball Tracker - Progressive Web App

A mobile-friendly web application for tracking golf ball putting using computer vision.

## Features

✅ **Camera Access** - Uses your phone's camera directly
✅ **Ball Detection** - OpenCV.js powered white ball detection
✅ **ROI Drawing** - Define region of interest to ignore background
✅ **Ball Calibration** - Adjust detection for different ball sizes
✅ **Auto Tracking** - Automatically starts/stops putts
✅ **Statistics** - Track hits, misses, accuracy
✅ **Offline Capable** - Works without internet once installed
✅ **Installable** - Add to home screen as an app

## Installation

### Option 1: Run Locally with Python

1. **Navigate to the app directory:**
   ```bash
   cd /Users/jontyrule/putt_app/app
   ```

2. **Start a local server:**
   ```bash
   # Python 3
   python3 -m http.server 8000
   
   # Or Python 2
   python -m SimpleHTTPServer 8000
   ```

3. **Access on your phone:**
   - Make sure your phone and computer are on the same WiFi
   - Find your computer's IP address:
     ```bash
     # macOS
     ifconfig | grep "inet " | grep -v 127.0.0.1
     ```
   - On your phone's browser, go to: `http://YOUR_IP:8000`
   - Example: `http://192.168.1.100:8000`

4. **Install as App:**
   - **iOS Safari**: Tap Share → Add to Home Screen
   - **Android Chrome**: Tap Menu (⋮) → Add to Home Screen

### Option 2: Deploy to Web Server

Deploy the `app` folder to any web hosting service:
- **GitHub Pages** (free)
- **Netlify** (free)
- **Vercel** (free)
- Any web server with HTTPS

**Important:** HTTPS is required for camera access on most browsers!

## Usage

1. **Start Camera** - Grant camera permissions
2. **Draw ROI** - Tap to create polygon around putting area
3. **Calibrate Ball** - Match circle to your ball size
4. **Set Target** - Tap where you want to aim
5. **Putt!** - Ball is automatically tracked

### Controls

- **⏸/▶ Pause/Play** - Pause to reset ball position
- **🔄 Restart** - Clear trajectory without scoring
- **💾 Save** - Export statistics to JSON
- **📊 Stats** - View performance metrics

### Tips

- Draw ROI to exclude background clutter
- Calibrate ball size for best detection
- Use "Medium White" or "Bright White" detection
- Ball auto-scores when it stops (~1 second)
- Works best with good lighting

## Technical Details

### Technologies
- **HTML5 Canvas** - Video processing and overlay
- **OpenCV.js** - Computer vision and ball detection
- **WebRTC** - Camera access
- **PWA** - Offline capability and installability
- **Service Worker** - Caching for offline use

### Detection Algorithm
1. HSV color space filtering for white ball
2. Contour detection with circularity check (>0.4)
3. Size validation (perspective-aware)
4. Jump filtering (max 150px movement)
5. Position smoothing (3-frame average)
6. ROI boundary checking

### Performance
- Real-time processing at camera framerate
- Minimal latency (<100ms)
- Optimized for mobile devices

## Browser Compatibility

- ✅ Chrome/Edge (Android/iOS) - Best support
- ✅ Safari (iOS) - Full support
- ✅ Firefox (Android) - Full support
- ⚠️ Older browsers - May lack camera API

## Troubleshooting

### Camera not working
- Grant camera permissions in browser settings
- Use HTTPS (required for camera access)
- Try different browser
- Check if camera is in use by another app

### Ball not detected
- Adjust detection method (Medium/Bright White)
- Calibrate ball size
- Ensure good lighting
- Check ROI includes ball path

### App slow/laggy
- Close other apps
- Reduce camera resolution in code
- Clear browser cache
- Try on newer device

## Development

### Project Structure
```
app/
├── index.html          # Main HTML structure
├── styles.css          # Mobile-first styling
├── tracker.js          # Game logic and OpenCV
├── manifest.json       # PWA configuration
└── README.md          # This file
```

### Customization

**Change detection sensitivity:**
Edit `tracker.js` line ~15:
```javascript
detectionMethods: [
    { name: "Medium White", lower: [0, 0, 150], upper: [180, 50, 255] },
    // Add your own HSV ranges
]
```

**Adjust hit radius:**
Edit `tracker.js` line ~35:
```javascript
hitRadius: 30,  // pixels
```

**Change auto-end timing:**
Edit `tracker.js` line ~40:
```javascript
stationaryThreshold: 30,  // frames (~1 second at 30fps)
```

## Future Enhancements

- [ ] Video recording capability
- [ ] Slow-motion replay
- [ ] Multiple ball tracking
- [ ] Distance calibration (px → cm)
- [ ] Cloud statistics sync
- [ ] Social sharing

## License

MIT License - Feel free to modify and use!

## Credits

Built with OpenCV.js for computer vision processing.
