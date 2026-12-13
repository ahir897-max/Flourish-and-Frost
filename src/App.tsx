import { RouterProvider } from "react-router";
import { router } from "./routes";

export type Page =
  | "home"
  | "about"
  | "location"
  | "order"
  | "gallery"
  | "pricing"
  | "payment"
  | "login"
  | "signup"
  | "my-orders"
  | "admin";

export default function App() {
  return <RouterProvider router={router} />;
}
