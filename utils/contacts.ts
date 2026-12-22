/* Единый источник контактных данных компании.
   При смене телефона/Telegram/почты меняйте только этот файл. */
export const PHONE = "+998 (93) 641-85-45";
export const PHONE2 = "+998 (90) 634-45-75";
export const PHONE_RAW = "+998936418545";
export const EMAIL = "bashfergana@mail.ru";
export const TELEGRAM = "@BahodirBX";
export const TELEGRAM_URL = "https://t.me/BahodirBX";
export const YOUTUBE_URL = "https://www.youtube.com/@biogumusfargonaekogumus8419";
export const LINKEDIN_URL = "https://www.linkedin.com/in/bahadir-solijonov-734686338";

/* Координаты для карты (Фергана, ул. Бабура, 38). Виджет показывает только
   пин по точке, без панели результатов поиска. При переезде поменяйте
   координаты (порядок в pt/ll у Яндекса — долгота,широта). */
export const MAP_LAT = "40.389200";
export const MAP_LON = "71.772094";
export const YANDEX_MAP_EMBED_URL = `https://yandex.ru/map-widget/v1/?ll=${MAP_LON},${MAP_LAT}&z=16&pt=${MAP_LON},${MAP_LAT},pm2rdm`;
export const YANDEX_MAP_ROUTE_URL = `https://yandex.ru/maps/?rtext=~${MAP_LAT},${MAP_LON}`;

/** Ссылка на чат с готовым текстом: человеку останется нажать «Отправить». */
export const telegramText = (text: string) => `${TELEGRAM_URL}?text=${encodeURIComponent(text)}`;
