# Local Server Setup

## Quick Start

From the `observer-shell` directory, run:

```bash
npm start
```

or directly:

```bash
python serve.py
```

## Testing on Mobile

1. **Start the server** on your desktop/laptop
2. **Note the IP address** displayed in the terminal (e.g., `http://192.168.1.100:8000/observer.html`)
3. **Ensure your phone is on the same WiFi network** as your computer
4. **Open the URL** in your phone's browser

## Troubleshooting

- **Can't connect from phone?** Make sure both devices are on the same WiFi network
- **Firewall blocking?** You may need to allow Python through your firewall temporarily
- **Port already in use?** Edit `serve.py` and change `PORT = 8000` to another port

## What This Does

- Serves the observer-shell from the current directory
- Adds CORS headers for local development
- Disables caching for easier testing
- Shows your local IP for mobile access
