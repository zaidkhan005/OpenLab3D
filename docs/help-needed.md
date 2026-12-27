# How you can help: tasks that need you

Status: 2026-12-27. This file lists every open item that needs a person,
a machine, a device or a decision. Each item says what is missing, what you do,
and what to send back. The agent cannot do these items in its cloud container.

Rules for all items:

- Send results with the date, the machine, the operating system and the app
  version or commit. The agent records them in
  [testing/test-report.md](testing/test-report.md).
- Do not send secrets in the chat. Public keys and public URLs are safe.
  Private keys and passwords are not.
- If a step fails, send the exact message. Do not fix it alone.

## 0. Run the app on your computer (needed for items 1 to 6)

You need Node.js 22 or newer.

```bash
git clone https://github.com/zaidkhan005/OpenLab3D.git
cd OpenLab3D
git checkout freebuff/24bab52194ad2bd99758acc9
npm ci
npm run build
npm run preview
```

Open the address that `npm run preview` prints (usually
`http://localhost:4173`). Press `Ctrl+C` in the terminal to stop it.

For a live copy while you work, use `npm run dev` instead of
`npm run build` and `npm run preview`.

## 1. Desktop app (B-01, B-05)

**Missing:** the Rust tools, and a Windows or macOS machine to build and test
an installer. The container has no root, so it cannot install the Linux
libraries that Tauri needs.

**What you do — choose one path.**

Path A: give the agent a build machine.

1. Say "add the desktop shell and the Windows/macOS build jobs".
2. The agent writes the Tauri shell, the SQLite storage backend and a GitHub
   Actions workflow with `windows-latest` and `macos-latest` jobs.
3. The runners build the installers and attach them to the run. You download
   them and install them on a real machine.
4. You check item 0 in the installed app: the window opens, the 3D view starts,
   and the data stays after you close and open the app.

Path B: build it on your own computer.

1. Install Rust from <https://rustup.rs>.
2. Windows only: install "Visual Studio Build Tools" with the C++ workload,
   and WebView2 (it is already on Windows 11).
3. macOS only: run `xcode-select --install`.
4. Clone the repository as in item 0, then run `npm ci` and `npm run build`.
5. Send the agent the exact error message of the first build attempt. The
   Tauri files do not exist yet; the agent writes them, then you repeat.

**What to send back:** the installer type (`.msi`, `.dmg`, `.AppImage`), the
machine and OS version, and whether the 3D view and the saved data work.

## 2. Camera tracking (B-02)

**Missing:** a webcam, a machine with a GPU, and a decision on the tracking
library. The app shows "Camera tracking: unavailable" on purpose.

**What you do.**

1. Confirm the tracking library: MediaPipe Tasks Vision in the browser
   (the plan in `decisions/ADR-0014-tracking-provider-deferred.md`).
2. When the agent asks, download the pinned model files and send their exact
   version and SHA-256. The agent pins them in the repository.
3. After the agent adds the provider, run this privacy check:
   - Open the app in Chrome or Edge.
   - Press F12, open the Network tab, and tick "Preserve log".
   - Use the app for 2 minutes with tracking on, then close it.
   - Filter the list for requests that are not `localhost`.
   - Take a screenshot of the empty list.
4. Test seated and standing use, normal light and dim light.

**What to send back:** the screenshot of the network list, the webcam model,
the frame rate you see, and any tracking error (hand lost, jump, lag).

## 3. Speed and memory numbers (B-11)

**Missing:** the reference machines (MacBook Air M2 8 GB and a Windows laptop).

**What you do on each machine.**

1. Run item 0 with `npm run preview`.
2. Open the app in Chrome or Edge at 1440×900. Close other apps.
3. Press F12. Open the three-dot menu, then More tools, then "Rendering".
   Tick "Frame Rendering Stats". A frame rate counter appears.
4. Open the Console drawer, choose "Performance monitor", and tick CPU usage,
   JS heap size and DOM nodes.
5. Wait 60 s without touching the app. Write down the frame rate, CPU and
   memory. This is the idle baseline.
6. Select the Ohm's law experiment, press Start, and take 5 readings with the
   slider. Wait 60 s. Write down the same three numbers.
7. Open the Performance tab, press Record for 10 s during the run, stop, and
   save the profile.
8. Open the operating system monitor (Activity Monitor or Task Manager) and
   write down the peak memory of the browser process group.
9. On the Mac, run `powermetrics --samplers thermal -n 1` in a terminal and
   keep the output. It needs `sudo`.

**What to send back:** for each machine: model, RAM, OS version, browser
version, commit, power setting (battery or plugged in), and the numbers from
steps 5, 6, 8 and 9. Attach the saved profile and the raw text.

## 4. Usability test with people (B-12)

**Missing:** people who try the app, seated and standing.

**What you do.**

1. Find 5 to 8 people. At least 2 sit and at least 2 stand.
2. Book 30 minutes each. Use a quiet room.
3. Ask each person to do these tasks, one by one, without help:
   - Start the mass-on-a-spring experiment.
   - Record 5 periods.
   - Read the mean period and the spring constant.
   - Change the mass and record again.
   - Save the run, then find it again.
   - Make the PDF report.
   - Set the text to Extra large and turn on high contrast.
   - Use only the keyboard for one task.
4. For each task write: done or not done, time in seconds, what went wrong,
   and what the person said.
5. Ask four questions at the end:
   - What was easy?
   - What was confusing?
   - Did anything make you feel unwell (motion, eye strain)?
   - Would you use this for study? Why?
6. Do not record the person's face or name. Use a code such as P1, P2.

**What to send back:** one line per person and task, the answers to the four
questions, and the date. The agent writes the usability section of the test
report. Until then, the experiments stay `experimental`.

## 5. Physical gamepad (TD-33)

**Missing:** a real controller. The tests use a fake one.

**What you do.**

1. Plug in an Xbox, DualSense or similar standard controller. Press a button
   so the system sees it.
2. Run item 0. Open the Controls tab. The name of the controller must appear.
3. Try each control and write "works" or "does not work":
   - Left stick moves the view; right stick looks around.
   - Right trigger walks; hold it and move.
   - A selects an apparatus part; A again grabs and releases.
   - B deselects.
   - LB and RB turn a selected knob.
4. Repeat on Windows if you can.

**What to send back:** the controller model, the operating system, and the
list of works / does not work.

## 6. Screen reader (TD-23)

**Missing:** a screen reader run. Nobody has listened to the app.

**What you do.**

1. Windows: install NVDA (free) from <https://www.nvaccess.org>. macOS: press
   Cmd+F5 for VoiceOver.
2. Run item 0 and open the app in Chrome, Edge or Safari.
3. Listen to the header, then press Tab through every control. Then use the
   screen reader's element list (NVDA: Insert+F7) and read the page.
4. Write down every place where:
   - a control has no name, or a name that is wrong;
   - the 3D view is not announced;
   - the reading order is confusing;
   - text is cut off at 200 % zoom.
5. Do not fix anything. Send the list.

**What to send back:** the screen reader and version, the browser, and the
list of problems with the words the screen reader said.

## 7. Package signing and a download library (B-21, B-16, OQ-10)

**Missing:** your decision on where packages are hosted, and a signing key.

**What you do.**

1. Choose the host for the package index. The simplest option is GitHub
   Pages on this repository, because the agent can publish there. Other
   options are a university server or a cloud bucket.
2. Make an Ed25519 key pair on a computer you control, offline:
   ```bash
   openssl genpkey -algorithm ed25519 -out openlab-private.pem
   openssl pkey -in openlab-private.pem -pubout -out openlab-public.pem
   ```
3. Keep `openlab-private.pem` offline and never send it. Send the text of
   `openlab-public.pem`; a public key is safe to share.
4. Tell the agent the host address and the public key.
5. The agent then adds: a sign script, the signed index format, signature
   verification on import, and the download and update flow.

**What to send back:** the host address, the public key, and who may publish.
If the private key leaks, make a new pair and tell the agent at once.

## 8. Real apparatus models (B-07)

**Missing:** real 3D model files. The app draws simple shapes today, and the
agent will not fake fidelity with stand-in models.

**What you do.**

1. Get one model for each apparatus:
   - mass on a spring (hanger, mass, spring, stand);
   - power supply with a knob, plus a resistor board;
   - burette with a stopcock, a flask and a stand;
   - optical bench with a lens, a screen and a lamp.
2. Use models with a clear licence: CC0 or CC-BY. Good sources are Sketchfab
   with the licence filter, Poly Haven, or a model you make in Blender.
3. For each model check: GLB format, metres as the unit, Y up, less than 2 MB,
   and no animation.
4. Put the files in a folder `assets/models/` and add a text file with the
   author, the source link and the licence for each model.
5. Send the folder, or a link to it, and the licence text.

**What to send back:** the model files, the licence of each, and which part of
the apparatus each model is. The agent then writes the build-time pipeline
(validate, hash, manifest) and replaces the simple shapes. If you cannot get
models, say so; the app keeps the simple shapes and says so in the interface.

## 9. Decisions that need you

| Item | Question | Default if you do not decide |
| --- | --- | --- |
| OQ-04 physics | Do we need real physics (carrying, pouring) for the first release? | No physics; apparatus motion stays visual, and the app says so |
| OQ-06 macOS | Which is the oldest Mac your students use? | The app targets the current macOS; older Macs are untested |
| OQ-10 hosting | Where do packages live? | No downloads; only built-in packages and file import |
| B-15 assessment | Does the app need marks, viva questions and a teacher view? | No; the app stays a laboratory, not an exam tool |

Answer with one sentence per item. The agent records the answer in the
decision file and changes the plan.

## 10. Small things you can do at any time

- Use the app and send a bug report: what you did, what you expected, what
  happened, and a screenshot.
- Run `npm run test:e2e` on your computer and send the result. It builds the
  app and runs 15 browser tests in Chromium, Firefox and WebKit.
- Tell the agent which experiment you need next (B-14). Each new experiment
  needs a procedure, theory, questions and validation cases.
- If an experiment needs statistics or curve fitting from Python (B-09), name
  the experiment. The agent adds the Python part only when an experiment
  needs it.
