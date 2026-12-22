/* Отдельный файл, чтобы в сборку попала только функция scroll, а не весь Motion:
   import("motion") целиком весит 74 КБ в сжатом виде. */
export { scroll } from "motion";
