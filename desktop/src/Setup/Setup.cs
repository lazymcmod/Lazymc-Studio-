using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Win32;

namespace LazymcSetup
{
    /// <summary>Per-user install: no admin rights, files in %LOCALAPPDATA%\Programs\Lazymc Studio.</summary>
    static class Installer
    {
        public const string AppName = "Lazymc Studio";
        // from <Version> in Setup.csproj, so the installer and Settings > Apps always show the real version
        public static readonly string Version = typeof(Installer).Assembly.GetName().Version.ToString(3);
        const string ExeName = "LazymcStudio.exe";
        const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\LazymcStudio";

        public static string InstallDir => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", AppName);
        public static string AppExe => Path.Combine(InstallDir, ExeName);
        static string StartMenuLink => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), AppName + ".lnk");
        static string DesktopLink => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), AppName + ".lnk");

        public static bool WebView2Present()
        {
            const string id = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
            foreach (var (hive, path) in new[] {
                (Registry.LocalMachine, @"SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\" + id),
                (Registry.LocalMachine, @"SOFTWARE\Microsoft\EdgeUpdate\Clients\" + id),
                (Registry.CurrentUser,  @"Software\Microsoft\EdgeUpdate\Clients\" + id) })
            {
                using (var k = hive.OpenSubKey(path))
                {
                    var pv = k?.GetValue("pv") as string;
                    if (!string.IsNullOrEmpty(pv) && pv != "0.0.0.0") return true;
                }
            }
            return false;
        }

        static void CloseRunningApp()
        {
            foreach (var p in Process.GetProcessesByName(Path.GetFileNameWithoutExtension(ExeName)))
            {
                try
                {
                    if (!string.Equals(p.MainModule?.FileName, AppExe, StringComparison.OrdinalIgnoreCase)) continue;
                    if (!p.CloseMainWindow() || !p.WaitForExit(4000)) { p.Kill(); p.WaitForExit(4000); }
                }
                catch { /* not ours or already gone */ }
            }
        }

        public static void Install(bool desktopShortcut, Action<double> progress)
        {
            CloseRunningApp();
            if (Directory.Exists(InstallDir))
                foreach (var e in new DirectoryInfo(InstallDir).EnumerateFileSystemInfos())
                {
                    // the running uninstaller copy can stay; it is replaced below
                    if (e is DirectoryInfo d) d.Delete(true);
                    else if (!e.Name.Equals("Uninstall.exe", StringComparison.OrdinalIgnoreCase)) e.Delete();
                }
            Directory.CreateDirectory(InstallDir);

            long total, done = 0;
            using (var res = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
            using (var zip = new ZipArchive(res, ZipArchiveMode.Read))
            {
                total = Math.Max(1, zip.Entries.Sum(x => x.Length));
                var rootFull = Path.GetFullPath(InstallDir + Path.DirectorySeparatorChar);
                foreach (var entry in zip.Entries)
                {
                    var dest = Path.GetFullPath(Path.Combine(InstallDir, entry.FullName));
                    if (!dest.StartsWith(rootFull, StringComparison.OrdinalIgnoreCase)) continue;
                    if (entry.FullName.EndsWith("/")) { Directory.CreateDirectory(dest); continue; }
                    Directory.CreateDirectory(Path.GetDirectoryName(dest));
                    using (var src = entry.Open())
                    using (var dst = File.Create(dest))
                    {
                        var buf = new byte[81920]; int n;
                        while ((n = src.Read(buf, 0, buf.Length)) > 0)
                        {
                            dst.Write(buf, 0, n); done += n;
                            progress?.Invoke(0.95 * done / total);
                        }
                    }
                }
            }

            var uninst = Path.Combine(InstallDir, "Uninstall.exe");
            var self = Assembly.GetExecutingAssembly().Location;
            if (!string.Equals(Path.GetFullPath(self), Path.GetFullPath(uninst), StringComparison.OrdinalIgnoreCase))
                File.Copy(self, uninst, true);

            MakeShortcut(StartMenuLink);
            if (desktopShortcut) MakeShortcut(DesktopLink);
            else if (File.Exists(DesktopLink)) File.Delete(DesktopLink);

            long kb = new DirectoryInfo(InstallDir).EnumerateFiles("*", SearchOption.AllDirectories).Sum(f => f.Length) / 1024;
            using (var k = Registry.CurrentUser.CreateSubKey(UninstallKey))
            {
                k.SetValue("DisplayName", AppName);
                k.SetValue("DisplayVersion", Version);
                k.SetValue("Publisher", AppName);
                k.SetValue("DisplayIcon", AppExe);
                k.SetValue("InstallLocation", InstallDir);
                k.SetValue("UninstallString", "\"" + uninst + "\" /uninstall");
                k.SetValue("QuietUninstallString", "\"" + uninst + "\" /uninstall /silent");
                k.SetValue("EstimatedSize", (int)kb, RegistryValueKind.DWord);
                k.SetValue("NoModify", 1, RegistryValueKind.DWord);
                k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                k.SetValue("InstallDate", DateTime.Now.ToString("yyyyMMdd"));
            }
            progress?.Invoke(1);
        }

        public static void Uninstall()
        {
            CloseRunningApp();
            foreach (var l in new[] { StartMenuLink, DesktopLink }) if (File.Exists(l)) File.Delete(l);
            Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, false);
            // Saved "My formulas" live in %LOCALAPPDATA%\Lazymc Studio and are kept for a reinstall.
            if (!Directory.Exists(InstallDir)) return;
            foreach (var e in new DirectoryInfo(InstallDir).EnumerateFileSystemInfos())
            {
                try { if (e is DirectoryInfo d) d.Delete(true); else if (!e.Name.Equals("Uninstall.exe", StringComparison.OrdinalIgnoreCase)) e.Delete(); }
                catch { }
            }
            // this uninstaller is running from the folder, so a short-lived cmd removes it after we exit
            Process.Start(new ProcessStartInfo("cmd.exe",
                "/c ping 127.0.0.1 -n 3 >nul & rmdir /s /q \"" + InstallDir + "\"")
            { CreateNoWindow = true, UseShellExecute = false, WindowStyle = ProcessWindowStyle.Hidden });
        }

        static void MakeShortcut(string lnk)
        {
            var t = Type.GetTypeFromProgID("WScript.Shell");
            object shell = Activator.CreateInstance(t);
            try
            {
                object sc = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { lnk });
                var st = sc.GetType();
                st.InvokeMember("TargetPath", BindingFlags.SetProperty, null, sc, new object[] { AppExe });
                st.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, sc, new object[] { InstallDir });
                st.InvokeMember("IconLocation", BindingFlags.SetProperty, null, sc, new object[] { AppExe + ",0" });
                st.InvokeMember("Description", BindingFlags.SetProperty, null, sc, new object[] { "Formula simulations in 2D and 3D" });
                st.InvokeMember("Save", BindingFlags.InvokeMethod, null, sc, null);
                Marshal.FinalReleaseComObject(sc);
            }
            finally { Marshal.FinalReleaseComObject(shell); }
        }
    }

    static class Program
    {
        [STAThread]
        static int Main(string[] args)
        {
            bool silent = args.Any(a => a.Equals("/silent", StringComparison.OrdinalIgnoreCase) || a.Equals("/S"));
            bool uninstall = args.Any(a => a.Equals("/uninstall", StringComparison.OrdinalIgnoreCase));
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            if (uninstall)
            {
                if (!silent && MessageBox.Show("Remove Lazymc Studio from this PC?\n\nYour saved formulas are kept.", "Uninstall Lazymc Studio",
                        MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return 1;
                try { Installer.Uninstall(); }
                catch (Exception ex) { if (!silent) MessageBox.Show("Uninstall failed:\n" + ex.Message, "Lazymc Studio"); return 2; }
                if (!silent) MessageBox.Show("Lazymc Studio has been removed.", "Lazymc Studio", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return 0;
            }
            if (silent)
            {
                try { Installer.Install(true, null); return 0; }
                catch { return 2; }
            }
            Application.Run(new SetupForm());
            return 0;
        }
    }

    // ---------- UI: black and silver, to match the app ----------

    sealed class ChromeButton : Button
    {
        public bool Primary;
        bool hover;
        public ChromeButton()
        {
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true);
            Font = new Font("Segoe UI Semibold", 10f);
            Cursor = Cursors.Hand;
            Size = new Size(150, 40);
        }
        protected override void OnMouseEnter(EventArgs e) { hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { hover = false; Invalidate(); base.OnMouseLeave(e); }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias;
            g.Clear(Parent?.BackColor ?? Color.Black);
            var r = new Rectangle(0, 0, Width - 1, Height - 1);
            using (var path = Round(r, Height / 2))
            {
                Color top = Primary ? Color.FromArgb(hover ? 250 : 236, hover ? 250 : 236, hover ? 252 : 242) : Color.FromArgb(hover ? 64 : 48, hover ? 64 : 48, hover ? 72 : 54);
                Color bot = Primary ? Color.FromArgb(150, 150, 160) : Color.FromArgb(22, 22, 26);
                if (!Enabled) { top = Color.FromArgb(40, 40, 44); bot = Color.FromArgb(26, 26, 30); }
                using (var b = new LinearGradientBrush(r, top, bot, 90f)) g.FillPath(b, path);
                using (var p = new Pen(Primary ? Color.FromArgb(220, 220, 228) : Color.FromArgb(hover ? 170 : 96, hover ? 170 : 96, hover ? 182 : 106))) g.DrawPath(p, path);
            }
            var fg = !Enabled ? Color.FromArgb(110, 110, 118) : Primary ? Color.FromArgb(12, 12, 14) : Color.FromArgb(232, 232, 238);
            TextRenderer.DrawText(g, Text, Font, r, fg, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
            if (Focused && ShowFocusCues) using (var p = new Pen(Color.FromArgb(200, 200, 210)) { DashStyle = DashStyle.Dot })
                    g.DrawPath(p, Round(Rectangle.Inflate(r, -3, -3), Height / 2 - 3));
        }
        internal static GraphicsPath Round(Rectangle r, int rad)
        {
            var p = new GraphicsPath(); int d = rad * 2;
            p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure(); return p;
        }
    }

    sealed class ChromeBar : Control
    {
        double value;
        public double Value { get => value; set { this.value = Math.Max(0, Math.Min(1, value)); Invalidate(); } }
        public ChromeBar() { SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true); Height = 8; }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.Clear(Parent?.BackColor ?? Color.Black);
            var r = new Rectangle(0, 0, Width - 1, Height - 1);
            using (var path = ChromeButton.Round(r, Height / 2))
            using (var b = new SolidBrush(Color.FromArgb(30, 30, 34))) g.FillPath(b, path);
            int w = (int)(r.Width * value);
            if (w > Height)
            {
                var fr = new Rectangle(0, 0, w, Height - 1);
                using (var path = ChromeButton.Round(fr, Height / 2))
                using (var b = new LinearGradientBrush(fr, Color.FromArgb(120, 120, 130), Color.FromArgb(245, 245, 250), 0f))
                    g.FillPath(b, path);
            }
        }
    }

    sealed class SetupForm : Form
    {
        static readonly Color Ink = Color.FromArgb(236, 236, 242), Mute = Color.FromArgb(150, 150, 160), Bg = Color.FromArgb(10, 10, 12);
        readonly ChromeButton go = new ChromeButton { Primary = true, Text = "Install" };
        readonly ChromeButton cancel = new ChromeButton { Text = "Cancel" };
        readonly CheckBox desk = new CheckBox { Text = "Create a desktop shortcut", Checked = true, AutoSize = true };
        readonly ChromeBar bar = new ChromeBar { Visible = false };
        readonly Label status = new Label { AutoSize = false };
        bool installed;

        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int s);

        public SetupForm()
        {
            Text = "Lazymc Studio Setup";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            AutoScaleMode = AutoScaleMode.Dpi; AutoScaleDimensions = new SizeF(96f, 96f);
            ClientSize = new Size(720, 400);
            BackColor = Bg; ForeColor = Ink; Font = new Font("Segoe UI", 9.75f);

            var logo = new PictureBox { Location = new Point(28, 34), Size = new Size(300, 300), SizeMode = PictureBoxSizeMode.Zoom };
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("logo.png")) logo.Image = Image.FromStream(s);

            int x = 360;
            var title = new Label { Text = "Lazymc Studio", Font = new Font("Segoe UI Semibold", 22f), AutoSize = true, Location = new Point(x - 4, 46) };
            var sub = new Label { Text = "Formula simulations in 2D and 3D", ForeColor = Mute, AutoSize = true, Location = new Point(x, 92) };
            var ver = new Label { Text = "Version " + Installer.Version + "  ·  200+ formulas  ·  works offline", ForeColor = Mute, AutoSize = true, Location = new Point(x, 114) };
            var line = new Label { BackColor = Color.FromArgb(48, 48, 54), Location = new Point(x, 150), Size = new Size(330, 1) };
            var whereH = new Label { Text = "INSTALL FOLDER", Font = new Font("Segoe UI Semibold", 8f), ForeColor = Mute, AutoSize = true, Location = new Point(x, 166) };
            var where = new Label { Text = Installer.InstallDir, AutoEllipsis = true, Location = new Point(x, 184), Size = new Size(330, 36) };
            desk.Location = new Point(x, 228); desk.ForeColor = Ink;
            status.Location = new Point(x, 256); status.Size = new Size(330, 20); status.ForeColor = Mute;
            bar.Location = new Point(x, 282); bar.Width = 330;
            go.Location = new Point(x + 180, 330); cancel.Location = new Point(x, 330);

            if (!Installer.WebView2Present())
                status.Text = "Note: needs the Microsoft Edge WebView2 Runtime.";

            Controls.AddRange(new Control[] { logo, title, sub, ver, line, whereH, where, desk, status, bar, go, cancel });
            AcceptButton = go; CancelButton = cancel;
            cancel.Click += (s, e) => Close();
            go.Click += async (s, e) => { if (installed) Launch(); else await RunInstall(); };
        }

        protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); int on = 1; DwmSetWindowAttribute(Handle, 20, ref on, 4); }

        async Task RunInstall()
        {
            go.Enabled = cancel.Enabled = desk.Enabled = false;
            bar.Visible = true; status.ForeColor = Mute; status.Text = "Installing…";
            bool wantDesk = desk.Checked;
            try
            {
                await Task.Run(() => Installer.Install(wantDesk, p => BeginInvoke((Action)(() => bar.Value = p))));
                installed = true;
                bar.Value = 1;
                status.ForeColor = Ink; status.Text = "Installed. Find it in the Start menu" + (wantDesk ? " and on your desktop." : ".");
                go.Text = "Launch"; cancel.Text = "Close";
            }
            catch (Exception ex)
            {
                status.ForeColor = Color.FromArgb(255, 140, 140);
                status.Text = "Install failed: " + ex.Message;
                go.Text = "Try again";
            }
            go.Enabled = cancel.Enabled = true; desk.Enabled = !installed;
            go.Focus();
        }

        void Launch()
        {
            Process.Start(new ProcessStartInfo(Installer.AppExe) { WorkingDirectory = Installer.InstallDir, UseShellExecute = true });
            Close();
        }
    }
}
