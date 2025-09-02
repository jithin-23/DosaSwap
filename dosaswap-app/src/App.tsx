// App.tsx
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./components/Layout";
import SwapPage from "./pages/Swap";
import Liquidity from "./pages/Liquidity";
import FarmPage from "./pages/Farm";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />, 
    children: [
      { path: "/", element: <SwapPage/> },
      { path: "/liquidity", element: <Liquidity/> },
      { path: "/farms", element: <FarmPage/> }
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
