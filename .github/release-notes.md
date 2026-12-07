**Lazymc Studio: see the formula move.** 219 real science and engineering formulas, each with a live 2D or 3D simulation you drive with faders. Class 9 to 12 physics and chemistry, maths and shapes, and advanced geophone, inclinometer, accelerometer, strain gauge, gyroscope, pressure sensor and piezometer formulas. Works fully offline.

## Download

| System | File | How to install |
|---|---|---|
| **Windows 10 / 11** | `Lazymc-Studio-Windows-Setup.exe` | Run it and click **Install**. No admin rights needed. |
| **macOS 10.15+** (Apple Silicon and Intel) | `Lazymc-Studio-macOS.dmg` | Open it and drag **Lazymc Studio** into **Applications**. |
| **Linux** (any distro) | `Lazymc-Studio-Linux-x86_64.AppImage` | `chmod +x Lazymc-Studio-Linux-x86_64.AppImage`, then run it. |
| **Ubuntu / Debian** | `Lazymc-Studio-Linux-amd64.deb` | `sudo apt install ./Lazymc-Studio-Linux-amd64.deb` |
| **Fedora / openSUSE** | `Lazymc-Studio-Linux-x86_64.rpm` | `sudo dnf install ./Lazymc-Studio-Linux-x86_64.rpm` |

## First launch

The apps are not signed with paid developer certificates yet, so your system asks once before opening them:

- **Windows:** if SmartScreen says *"Windows protected your PC"*, click **More info → Run anyway**.
- **macOS:** right-click **Lazymc Studio** in Applications and choose **Open**, then **Open** again. Alternatively, go to **System Settings → Privacy & Security** and click **Open Anyway**. If macOS says the app *"is damaged"*, run `xattr -cr "/Applications/Lazymc Studio.app"` in Terminal and open it again.
- **Linux:** the intro video needs GStreamer's H.264 support. The AppImage includes it and the `.deb` installs it. On Fedora, install `gstreamer1-libav` from RPM Fusion. Everything else works without it.

## What's inside

- **Simulate:** every formula has an animated 2D drawing or 3D scene, with pause, restart and speed control.
- **Graph:** plot and animate several equations at once.
- **Make your own formula:** type any formula, for example `E = 0.5*m*v^2`, and get a live graph. It's saved on your computer.
- **Intro:** an animated logo intro plays every time the app opens. Press Skip, Esc, Enter or Space to skip it.
