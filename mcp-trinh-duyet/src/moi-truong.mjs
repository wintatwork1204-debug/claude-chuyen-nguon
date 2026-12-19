// Môi trường tối thiểu cho Chrome và Playwright: chỉ giữ biến cần để chạy, nên key và biến gỡ lỗi không lọt qua.
const GIU = /^(PATH|HOME|USER|LOGNAME|USERNAME|SHELL|LANG|LANGUAGE|LC_\w+|TZ|DISPLAY|WAYLAND_DISPLAY|XAUTHORITY|XDG_\w+|DBUS_SESSION_BUS_ADDRESS|TMPDIR|TEMP|TMP|SYSTEMROOT|SYSTEMDRIVE|WINDIR|LOCALAPPDATA|APPDATA|PROGRAMFILES(\(X86\))?|PROGRAMDATA|USERPROFILE|HOMEDRIVE|HOMEPATH|PATHEXT|COMSPEC)$/i;
export const moiTruongSach = (e = process.env) => Object.fromEntries(Object.entries(e).filter(([k]) => GIU.test(k)));
