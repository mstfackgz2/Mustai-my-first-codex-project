import { createBrowserRouter } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import Home from "../pages/Home";
import PlateService from "../pages/PlateService";
import TextService from "../pages/TextService";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "text-service", element: <TextService /> },
      { path: "plate-service", element: <PlateService /> },
    ],
  },
]);
