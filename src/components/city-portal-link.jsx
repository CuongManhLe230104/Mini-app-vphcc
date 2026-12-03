import { Icon } from "zmp-ui";
import { useZaloAction } from "./use-zalo-action";
import { openServicePortal } from "../services/zalo";

const CITY_PORTAL_URL = "https://www.hochiminhcity.gov.vn/";

export default function CityPortalLink() {
  const runZaloAction = useZaloAction();
  return (
    <button
      type="button"
      className="flex w-full items-center gap-3 rounded-xl bg-blue-700 p-4 text-left text-white active:opacity-80"
      onClick={() => runZaloAction(() => openServicePortal(CITY_PORTAL_URL))}
    >
      <Icon icon="zi-star" size={22} />
      <span className="flex-1 font-semibold">Cổng thông tin điện tử TP. Hồ Chí Minh</span>
      <Icon icon="zi-chevron-right" size={18} />
    </button>
  );
}
