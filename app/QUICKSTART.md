# 🏌️ Quick Start Guide - Golf Ball Tracker PWA

## Get Started in 3 Steps!

### Step 1: Start the Server

```bash
cd /Users/jontyrule/putt_app/app
./server.sh
```

### Step 2: Access on Your Phone

The script will show you a URL like:
```
http://192.168.1.100:8000
```

1. **Make sure your phone is on the same WiFi** as your computer
2. **Open your phone's browser** (Safari on iPhone, Chrome on Android)
3. **Type in the URL** shown by the server script

### Step 3: Install as App (Optional but Recommended!)

#### iPhone (Safari):
1. Tap the **Share** button (box with arrow)
2. Scroll down and tap **"Add to Home Screen"**
3. Tap **"Add"**
4. The app icon will appear on your home screen!

#### Android (Chrome):
1. Tap the **menu** button (three dots ⋮)
2. Tap **"Add to Home Screen"**
3. Tap **"Add"**
4. The app icon will appear on your home screen!

---

## Using the App

### First Time Setup:

1. **Start Camera** - Grant camera permission when asked
2. **Draw ROI** - Tap to create a polygon around your putting area
   - Tap at least 3 points to outline the green
   - Tap "Done ROI" when finished
3. **Calibrate** - Optional but recommended
   - Tap "Calibrate" button
   - Tap on the ball center
   - Adjust the slider to match the ball size
   - Tap "Done"
4. **Set Target** - Tap where you want to aim (the hole)
5. **Ready!** - Start putting!

### During Practice:

- Ball will **auto-start tracking** when it moves
- Ball will **auto-stop** when it's been still for ~1 second
- Trajectory is drawn automatically
- Statistics update in real-time

### Controls:

| Button | Function |
|--------|----------|
| ⏸/▶ | Pause/Resume tracking (to reposition ball) |
| 🔄 | Restart current putt without scoring |
| 💾 | Save statistics to file |
| 📊 | View/hide statistics panel |

---

## Troubleshooting

### ❌ Can't connect to server
- Check both devices are on the **same WiFi**
- Try the **localhost** URL on your computer first
- Make sure firewall isn't blocking port 8000

### ❌ Camera not working
- Grant camera permission in browser settings
- Close other apps using the camera
- Try refreshing the page
- On iOS, use **Safari** (not Chrome)

### ❌ Ball not detected
- Tap "Calibrate" and adjust ball size
- Try different detection methods in calibration panel
- Ensure good lighting
- Draw ROI to exclude background objects

### ❌ App is laggy
- Close other apps on your phone
- Try reducing camera resolution (requires code edit)
- Clear browser cache

---

## Tips for Best Results

✅ **Use a tripod** or stable phone mount  
✅ **Good lighting** helps detection  
✅ **Draw tight ROI** to exclude background  
✅ **Calibrate ball size** for your setup  
✅ **Medium White** detection works best for most balls  
✅ **Install as app** for fullscreen experience  

---

## What's Different from Python Version?

| Feature | Python Desktop | PWA Phone App |
|---------|---------------|---------------|
| **Camera** | IP Webcam app | Native camera |
| **Platform** | Mac only | Any phone |
| **Installation** | Python + OpenCV | Just a browser |
| **Offline** | Yes | Yes (after first load) |
| **UI** | OpenCV windows | Touch-optimized |
| **Speed** | Faster | Fast enough |

---

## Next Steps

Want to customize? Check out **README.md** for:
- Adjusting detection parameters
- Changing colors and UI
- Adding new features
- Deploying to the web (no server needed!)

Enjoy your putting practice! 🏌️⛳
