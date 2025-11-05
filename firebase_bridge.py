"""
Firebase Bridge: Read JSON lines from serial ports and push to Firebase Realtime Database.

Usage (Windows PowerShell):
  # Install dependencies
  pip install pyserial requests

  # Run with explicit COM ports and project id
  python .\firebase_bridge.py --project-id your-project-id --ports COM5 COM6 COM7 --baud 115200

Environment alternatives:
  setx FIREBASE_PROJECT_ID your-project-id
  setx SERIAL_PORTS "COM5,COM6,COM7"

Database path used:
  https://<project-id>.firebaseio.com/nodes/<node_id>.json

Notes:
- Each Arduino sketch prints one compact JSON object per line (newline-terminated).
- This script concurrently reads from all specified serial ports and PUTs each JSON object.
- Works even if only 1 or 2 nodes are connected; others are ignored.
"""

import argparse
import json
import os
import sys
import threading
import time
from typing import List, Optional

import requests
try:
    import serial  # type: ignore
    from serial import Serial
except Exception as e:
    print("pyserial not installed. Install with: pip install pyserial", file=sys.stderr)
    raise


def log(msg: str):
    ts = time.strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{ts}] {msg}")


def join_base(base_url: str, path: str) -> str:
    base = base_url.rstrip('/')
    if not path.startswith('/'):
        path = '/' + path
    return base + path

def make_firebase_url(project_id: str | None, database_url: str | None, node_id: str) -> str:
    if database_url:
        return join_base(database_url, f"/nodes/{node_id}.json")
    assert project_id, "project_id is required when database_url is not provided"
    return f"https://{project_id}.firebaseio.com/nodes/{node_id}.json"


def uploader_loop(port: str, baud: int, project_id: str | None, database_url: str | None, session: requests.Session, stop_event: threading.Event):
    try:
        with Serial(port=port, baudrate=baud, timeout=1) as ser:
            log(f"Opened {port} @ {baud} baud")
            # Drain initial noise
            ser.reset_input_buffer()
            while not stop_event.is_set():
                try:
                    line = ser.readline()
                    if not line:
                        continue
                    line = line.strip()
                    # Decode safely
                    try:
                        text = line.decode('utf-8', errors='ignore')
                    except Exception:
                        continue
                    text = text.strip()
                    if not text:
                        continue
                    # Parse JSON
                    try:
                        data = json.loads(text)
                    except json.JSONDecodeError as e:
                        log(f"{port} - Skipping non-JSON line: {text[:160]}")
                        continue

                    # Validate required fields
                    node_id = data.get('node_id')
                    if not node_id:
                        log(f"{port} - Missing node_id; skipping")
                        continue

                    # Ensure we keep a recent timestamp
                    if 'timestamp' not in data:
                        data['timestamp'] = int(time.time() * 1000)

                    url = make_firebase_url(project_id, database_url, node_id)
                    try:
                        resp = session.put(url, json=data, timeout=8)
                        if resp.ok:
                            log(f"{port} -> {node_id} PUT {resp.status_code}")
                        else:
                            log(f"{port} -> {node_id} ERROR {resp.status_code}: {resp.text[:140]}")
                    except Exception as e:
                        log(f"{port} -> {node_id} EXCEPTION: {e}")
                except serial.SerialException as se:
                    log(f"{port} - Serial error: {se}")
                    time.sleep(1)
                except Exception as e:
                    log(f"{port} - Unexpected error: {e}")
    except Exception as e:
        log(f"Failed to open {port}: {e}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Firebase Serial Bridge")
    parser.add_argument("--project-id", default=os.getenv("FIREBASE_PROJECT_ID", ""), help="Firebase project id (subdomain before .firebaseio.com). Ignored if --database-url is provided.")
    parser.add_argument("--database-url", default=os.getenv("FIREBASE_DATABASE_URL", ""), help="Full Firebase Realtime Database URL, e.g., https://<db-name>.asia-southeast1.firebasedatabase.app")
    parser.add_argument("--ports", nargs="*", default=None, help="List of serial ports (e.g., COM5 COM6 COM7)")
    parser.add_argument("--baud", type=int, default=115200, help="Serial baud rate")
    return parser.parse_args()


def get_ports_from_env_or_args(arg_ports: Optional[List[str]]) -> List[str]:
    if arg_ports:
        return arg_ports
    env_ports = os.getenv("SERIAL_PORTS", "").strip()
    if env_ports:
        return [p.strip() for p in env_ports.split(',') if p.strip()]
    return []


def main():
    args = parse_args()
    ports = get_ports_from_env_or_args(args.ports)
    db_url = args.database_url.strip() or None
    project_id = (args.project_id or "").strip() or None

    if not (db_url or project_id):
        log("Provide either --database-url or --project-id (or corresponding env vars).")
        sys.exit(1)

    if not ports:
        log("No serial ports provided. Use --ports or set SERIAL_PORTS env var (e.g., COM5,COM6,COM7)")
        sys.exit(1)

    if db_url:
        log(f"Database URL: {db_url}")
    else:
        log(f"Project: {project_id}")
    log(f"Listening on ports: {ports}")

    stop_event = threading.Event()
    threads: List[threading.Thread] = []
    session = requests.Session()

    try:
        for p in ports:
            t = threading.Thread(target=uploader_loop, args=(p, args.baud, project_id, db_url, session, stop_event), daemon=True)
            t.start()
            threads.append(t)

        # Wait until Ctrl+C
        while True:
            time.sleep(0.5)
    except KeyboardInterrupt:
        log("Stopping...")
        stop_event.set()
        for t in threads:
            t.join(timeout=2)
        log("Stopped.")


if __name__ == "__main__":
    main()
