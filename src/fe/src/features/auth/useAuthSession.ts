import { useCallback, useEffect, useRef, useState } from "react";
import { courseSelection, forgetCourse } from "./courseSelection";
import {
  api,
  ApiError,
  resetApiSession,
  setApiSubject,
  subscribeAuthFailure,
  type Row,
  type User,
} from "../../shared/api/api";

export function useAuthSession(
  preview: boolean,
  initialUser: User | null,
  initialData: Row,
) {
  const [user, setUser] = useState<User | null>(initialUser);
  const [data, setData] = useState<Row>(initialData);
  const [loading, setLoading] = useState(!preview);
  const [startupError, setStartupError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const epoch = useRef(0);
  const currentUser = useRef(user);
  currentUser.current = user;

  const clearSession = useCallback((message = "") => {
    epoch.current++;
    if (currentUser.current) forgetCourse(currentUser.current);
    resetApiSession();
    currentUser.current = null;
    setUser(null);
    setData({});
    setLoading(false);
    setStartupError("");
    setAuthNotice(message);
  }, []);

  useEffect(() => {
    if (preview) return;
    return subscribeAuthFailure((error) => {
      if (!currentUser.current) return;
      if (error.code === "PASSWORD_CHANGE_REQUIRED") {
        epoch.current++;
        resetApiSession();
        setUser((u) => u && { ...u, mustChangePassword: true });
        setData({});
        setLoading(false);
      } else
        clearSession("Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.");
    });
  }, [preview, clearSession]);

  const restore = useCallback(async () => {
    const request = ++epoch.current;
    setLoading(true);
    setStartupError("");
    try {
      const u = await api<User>("/me");
      if (request !== epoch.current) return;
      const course = courseSelection(u);
      setApiSubject(course.code, course.grade);
      const overview = u.mustChangePassword ? {} : await api<Row>("/overview");
      if (request !== epoch.current) return;
      setUser(u);
      setData(overview);
      setAuthNotice("");
    } catch (error) {
      if (request !== epoch.current) return;
      if (error instanceof ApiError && error.status === 401) clearSession();
      else setStartupError("Chưa kết nối được hệ thống. Vui lòng thử lại.");
    } finally {
      if (request === epoch.current) setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (preview) return;
    void restore();
    return () => {
      epoch.current++;
    };
  }, [preview, restore]);

  async function acceptLogin(u: User) {
    const request = ++epoch.current;
    resetApiSession();
    const course = courseSelection(u);
    setApiSubject(course.code, course.grade);
    const overview = u.mustChangePassword ? {} : await api<Row>("/overview");
    if (request !== epoch.current) return;
    setData(overview);
    setUser(u);
    setAuthNotice("");
    setStartupError("");
  }
  async function reload() {
    const request = epoch.current;
    const overview = await api<Row>("/overview");
    if (request !== epoch.current) return;
    setData(overview);
    if (overview.user) setUser(overview.user);
  }
  async function logout() {
    await api("/logout", "POST", {});
    clearSession();
  }
  return {
    user,
    setUser,
    data,
    setData,
    loading,
    setLoading,
    startupError,
    authNotice,
    restore,
    acceptLogin,
    reload,
    logout,
  };
}
