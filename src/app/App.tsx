import { RouterProvider } from "react-router";
import { PrototypeProvider } from "../store/PrototypeStore";
import { router } from "./routes";

export default function App() {
  return (
    <PrototypeProvider>
      <RouterProvider router={router} />
    </PrototypeProvider>
  );
}
