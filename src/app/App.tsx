import { RouterProvider } from "react-router";
import { AuthProvider } from "../auth/AuthContext";
import { AppStateProvider } from "../state/AppState";
import { router } from "./routes";

export default function App() {
  return (
    <AppStateProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </AppStateProvider>
  );
}
