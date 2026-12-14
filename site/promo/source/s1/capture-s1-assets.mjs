import { spawn } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildOwnedSkinCss } from '../../../../scripts/owned-skin-css.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../../..')
const assetsOutDir = join(here, 'assets')
const showcaseCssDir = join(root, 'site', 'showcase', 'generated', 'css')

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

const SIDEBAR_ICONS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;pointer-events:none" aria-hidden="true"><defs>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-panel-left-outline-regular"><path d="M13.5 1.5H2.5C1.94772 1.5 1.5 1.94772 1.5 2.5V13.5C1.5 14.0523 1.94772 14.5 2.5 14.5H13.5C14.0523 14.5 14.5 14.0523 14.5 13.5V2.5C14.5 1.94772 14.0523 1.5 13.5 1.5Z" stroke="currentColor"></path><path d="M5.5 1.5V14.5" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1.3" id="dsw-icon-new-chat-outline-medium"><path d="M2.37091 11.2501C1.58745 9.89288 1.32067 8.29835 1.61969 6.76006C1.91872 5.22177 2.76342 3.8433 3.99826 2.87846C5.2331 1.91362 6.77494 1.42737 8.33988 1.50925C9.90482 1.59113 11.3875 2.23562 12.5149 3.32406C13.6425 4.41269 14.3387 5.87206 14.4754 7.4334C14.612 8.99474 14.18 10.5529 13.2587 11.8209C12.3375 13.0888 10.9891 13.9813 9.46194 14.3337C8.18691 14.628 6.85895 14.5294 5.64989 14.0605C5.1712 13.8748 4.76962 13.4932 4.26534 13.3967C3.67413 13.2835 2.95257 13.5598 2.03794 14.3337" stroke="currentColor"></path><path d="M8 5V11" stroke="currentColor"></path><path d="M5 8H11" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-plugin-pinwheel-outline-regular"><path d="M7.84457 5.06199C11.6605 4.93876 14.7962 6.14848 14.8484 7.76397C14.8875 8.97461 13.1838 10.0696 10.7215 10.5942" stroke="currentColor"></path><path d="M5.12742 8.07731C5.00419 4.26138 6.21391 1.12568 7.8294 1.07351C9.04004 1.03441 10.135 2.73808 10.6596 5.20037" stroke="currentColor"></path><path d="M8.02457 10.6802C4.20865 10.8034 1.07294 9.5937 1.02077 7.97821C0.981678 6.76758 2.68535 5.67262 5.14763 5.14798" stroke="currentColor"></path><path d="M10.7476 7.89535C10.8708 11.7113 9.66109 14.847 8.0456 14.8991C6.83496 14.9382 5.74 13.2346 5.21536 10.7723" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-clock-outline-regular"><path d="M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14Z" stroke="currentColor"></path><path d="M8 4.31V8.46L11 10.08" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" id="dsw-icon-apps-add-outline-regular"><rect x="2.25" y="2.25" width="4" height="4" rx="1"></rect><rect x="2.25" y="9.75" width="4" height="4" rx="1"></rect><rect x="9.75" y="9.75" width="4" height="4" rx="1"></rect><path d="M11.75 1.75v5M9.25 4.25h5"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-search-outline-regular"><path d="M6.58727 11.8586C9.55061 11.8586 11.9529 9.45637 11.9529 6.49304C11.9529 3.5297 9.55061 1.12744 6.58727 1.12744C3.62394 1.12744 1.22168 3.5297 1.22168 6.49304C1.22168 9.45637 3.62394 11.8586 6.58727 11.8586Z" stroke="currentColor"></path><path d="M10.2991 10.3933L14.7783 14.8725" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1" id="dsw-icon-sliders-two-outline-regular"><path d="M2.3 5h5.85M12.05 5h1.65"></path><circle cx="9.95" cy="5" r="1.45"></circle><path d="M2.3 11h1.65M7.85 11h5.85"></path><circle cx="5.75" cy="11" r="1.45"></circle></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-project-add-outline-regular"><path d="M5.54492 2.06738C5.91034 2.06754 6.26318 2.20149 6.53711 2.44336L7.94043 3.68164V4.7998C7.71462 4.74105 7.50367 4.63139 7.32617 4.47461L5.87598 3.19238C5.78477 3.11185 5.66658 3.06754 5.54492 3.06738H2.94922C2.67322 3.06738 2.44946 3.29145 2.44922 3.56738V12.4326C2.44927 12.7087 2.67311 12.9326 2.94922 12.9326H12.9326C13.2086 12.9325 13.4326 12.7086 13.4326 12.4326V8.53613H14.4326V12.4326C14.4326 13.2609 13.7609 13.9325 12.9326 13.9326H2.94922C2.12083 13.9326 1.44927 13.261 1.44922 12.4326V3.56738C1.44946 2.73916 2.12094 2.06738 2.94922 2.06738H5.54492Z" fill="currentColor"></path><path d="M9.75977 4.50208H14.5509" stroke="currentColor"></path><path d="M12.1492 6.89758L12.1492 2.10642" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-folder-open-regular"><path d="M2.55912 7.93683C2.67584 7.49906 3.0723 7.19446 3.52536 7.19446H13.6491C14.3061 7.19446 14.7846 7.81725 14.6153 8.45209L13.4411 12.856C13.3244 13.2938 12.9279 13.5984 12.4748 13.5984H2.35113C1.69411 13.5984 1.21562 12.9756 1.38489 12.3407L2.55912 7.93683Z" fill="currentColor" opacity="0.16"></path><path d="M13.6491 6.69446C14.6346 6.69453 15.3522 7.62895 15.0983 8.58118L13.9245 12.9845C13.7494 13.6412 13.1539 14.0988 12.4743 14.0988H2.35126C1.36574 14.0988 0.648153 13.1643 0.902044 12.212L2.07587 7.80774C2.25102 7.15128 2.84567 6.69455 3.52509 6.69446H13.6491ZM3.52509 7.69446C3.29865 7.69455 3.10004 7.84674 3.04169 8.06555L1.86786 12.4698C1.78345 12.7872 2.02285 13.0988 2.35126 13.0988H12.4743C12.7007 13.0988 12.8992 12.9463 12.9577 12.7277L14.1325 8.32336C14.2171 8.00598 13.9776 7.69453 13.6491 7.69446H3.52509Z" fill="currentColor"></path><path d="M4.7666 1.90137C5.13227 1.90144 5.48571 2.03525 5.75977 2.27734L7.27246 3.61328C7.36379 3.69382 7.48174 3.73828 7.60352 3.73828H12.3994C13.2276 3.73841 13.8993 4.41005 13.8994 5.23828V6.7168C13.8183 6.70327 13.735 6.69436 13.6494 6.69434H12.8994V5.23828C12.8993 4.96233 12.6754 4.73841 12.3994 4.73828H7.60352C7.23781 4.73828 6.88446 4.60438 6.61035 4.3623L5.09766 3.02637C5.00636 2.94576 4.88838 2.90144 4.7666 2.90137H2.0498C1.77366 2.90137 1.5498 3.12523 1.5498 3.40137V9.78223L0.902344 12.2119C0.648452 13.1642 1.36604 14.0986 2.35156 14.0986H2.0498C1.2214 14.0986 0.549838 13.427 0.549805 12.5986V3.40137C0.549805 2.57294 1.22138 1.90137 2.0498 1.90137H4.7666Z" fill="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-triangle-right-fill-regular"><path d="M5.5 4.5C5.5 4.40714 5.52586 4.31612 5.57467 4.23713C5.62349 4.15815 5.69334 4.09431 5.77639 4.05279C5.85945 4.01126 5.95242 3.99368 6.0449 4.00202C6.13738 4.01036 6.22572 4.04429 6.3 4.1L10.967 7.6C11.0291 7.64657 11.0795 7.70697 11.1142 7.77639C11.1489 7.84582 11.167 7.92238 11.167 8C11.167 8.07762 11.1489 8.15418 11.1142 8.22361C11.0795 8.29303 11.0291 8.35343 10.967 8.4L6.3 11.9C6.22572 11.9557 6.13738 11.9896 6.0449 11.998C5.95242 12.0063 5.85945 11.9887 5.77639 11.9472C5.69334 11.9057 5.62349 11.8419 5.57467 11.7629C5.52586 11.6839 5.5 11.5929 5.5 11.5V4.5Z" fill="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-ellipsis-outline-regular"><path d="M3 9C3.55228 9 4 8.55228 4 8C4 7.44772 3.55228 7 3 7C2.44772 7 2 7.44772 2 8C2 8.55228 2.44772 9 3 9Z" fill="currentColor"></path><path d="M8 9C8.55228 9 9 8.55228 9 8C9 7.44772 8.55228 7 8 7C7.44772 7 7 7.44772 7 8C7 8.55228 7.44772 9 8 9Z" fill="currentColor"></path><path d="M13 9C13.5523 9 14 8.55228 14 8C14 7.44772 13.5523 7 13 7C12.4477 7 12 7.44772 12 8C12 8.55228 12.4477 9 13 9Z" fill="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1.3" id="dsw-icon-ellipsis-outline-medium"><path d="M3 9C3.55228 9 4 8.55228 4 8C4 7.44772 3.55228 7 3 7C2.44772 7 2 7.44772 2 8C2 8.55228 2.44772 9 3 9Z" fill="currentColor"></path><path d="M8 9C8.55228 9 9 8.55228 9 8C9 7.44772 8.55228 7 8 7C7.44772 7 7 7.44772 7 8C7 8.55228 7.44772 9 8 9Z" fill="currentColor"></path><path d="M13 9C13.5523 9 14 8.55228 14 8C14 7.44772 13.5523 7 13 7C12.4477 7 12 7.44772 12 8C12 8.55228 12.4477 9 13 9Z" fill="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-paperclip-outline-regular"><path d="M12.75 4.5V9.5C12.75 10.7598 12.2496 11.968 11.3588 12.8588C10.468 13.7496 9.25978 14.25 8 14.25C6.74022 14.25 5.53204 13.7496 4.64124 12.8588C3.75045 11.968 3.25 10.7598 3.25 9.5V5C3.25 4.13805 3.59241 3.3114 4.2019 2.7019C4.8114 2.09241 5.63805 1.75 6.5 1.75C7.36195 1.75 8.1886 2.09241 8.7981 2.7019C9.40759 3.3114 9.75 4.13805 9.75 5V9.5C9.75 9.96413 9.56563 10.4092 9.23744 10.7374C8.90925 11.0656 8.46413 11.25 8 11.25C7.53587 11.25 7.09075 11.0656 6.76256 10.7374C6.43437 10.4092 6.25 9.96413 6.25 9.5V5.5" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-goal-outline-regular"><path d="M14.5001 8C14.5 9.28552 14.1188 10.5422 13.4045 11.611C12.6903 12.6799 11.6752 13.5129 10.4875 14.0049C9.29982 14.4968 7.99295 14.6255 6.73212 14.3747C5.4713 14.124 4.31314 13.505 3.4041 12.596C2.49514 11.687 1.87614 10.5288 1.62537 9.26798C1.37459 8.00716 1.50331 6.70028 1.99525 5.51261C2.48719 4.32494 3.32025 3.30981 4.3891 2.59557C5.45795 1.88134 6.71458 1.50008 8.0001 1.5" stroke="currentColor"></path><path d="M11.5 8C11.5001 8.69227 11.2948 9.36901 10.9102 9.94463C10.5257 10.5202 9.97901 10.9689 9.33944 11.2338C8.69986 11.4987 7.99609 11.5681 7.31712 11.433C6.63816 11.2979 6.01449 10.9645 5.52501 10.475C5.03548 9.98552 4.70209 9.36185 4.56702 8.68289C4.43195 8.00392 4.50127 7.30015 4.76619 6.66057C5.03112 6.021 5.47976 5.47436 6.05538 5.08978C6.631 4.70519 7.30774 4.49995 8.00001 4.5" stroke="currentColor"></path><path d="M8.00024 7.99976L11.2 4.80005" stroke="currentColor"></path><path d="M12.4719 5.62245C12.4246 5.66972 12.3569 5.69025 12.2913 5.67715L10.7814 5.37555C10.7022 5.35972 10.6402 5.29781 10.6244 5.2186L10.3228 3.70866C10.3097 3.6431 10.3302 3.57533 10.3775 3.52806L12.1826 1.723C12.2863 1.61929 12.4627 1.65879 12.5122 1.79684L12.9271 2.95225C12.9472 3.00847 12.9915 3.05272 13.0477 3.07291L14.2031 3.48774C14.3412 3.5373 14.3807 3.71368 14.277 3.81739L12.4719 5.62245Z" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-plan-outline-regular"><path d="M4.9375 5.90295H11.0625" stroke="currentColor"></path><path d="M4.9375 9.02991H8.27841" stroke="currentColor"></path><path d="M12.5 1.32617C13.3039 1.32617 14 1.95171 14 2.77637V7.61328L13 8.68164V2.77637C13 2.55186 12.8007 2.32617 12.5 2.32617H3.5C3.1993 2.32617 3 2.55186 3 2.77637V13.2246C3.00044 13.4489 3.19963 13.6738 3.5 13.6738H8.32812L7.39258 14.6738H3.5C2.69637 14.6738 2.00042 14.0489 2 13.2246V2.77637C2 1.95171 2.69613 1.32617 3.5 1.32617H12.5Z" fill="currentColor"></path><path d="M8.97212 14.3693C9.17511 14.5723 9.37811 14.7753 9.5811 14.9783C9.67012 14.8953 9.75914 14.8123 9.84815 14.7293C11.4505 13.2352 13.0528 11.7411 14.6551 10.247C14.7441 10.164 14.8331 10.081 14.9221 9.99803C14.5989 9.6748 14.2756 9.35157 13.9524 9.02834C13.8694 9.11736 13.7864 9.20637 13.7034 9.29539C12.2093 10.8977 10.7152 12.5 9.22113 14.1023C9.13813 14.1913 9.05513 14.2803 8.97212 14.3693Z" fill="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-paper-plane-outline-regular"><path d="M4.74024 9.11029L1.82882 7.79865C1.75022 7.76323 1.75026 7.65161 1.82889 7.61626L12.9665 2.60943C13.0354 2.57846 13.1125 2.63213 13.1073 2.70749L12.3914 13.1388C12.3864 13.2117 12.3073 13.2548 12.2433 13.2194L6.12677 9.83657" stroke="currentColor"></path><path d="M8.44336 11.0825L6.2832 13.2843C6.22048 13.3482 6.11182 13.3038 6.11182 13.2143V9.86772C6.11182 9.84165 6.122 9.8166 6.1402 9.79793L12.972 2.78748" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-compact-outline-regular"><path opacity="0.35" d="M8 14.5C11.5899 14.5 14.5 11.5899 14.5 8C14.5 4.41015 11.5899 1.5 8 1.5C4.41015 1.5 1.5 4.41015 1.5 8C1.5 11.5899 4.41015 14.5 8 14.5Z" stroke="currentColor"></path><path d="M8 1.5C8.85359 1.5 9.69883 1.66813 10.4874 1.99478C11.2761 2.32144 11.9926 2.80022 12.5962 3.40381C13.1998 4.00739 13.6786 4.72394 14.0052 5.51256C14.3319 6.30117 14.5 7.14641 14.5 8" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-data-outline-regular"><path d="M7.8667 0.349609C8.96906 0.349634 10.0601 0.481272 11.0317 0.735352C11.9973 0.987845 12.8453 1.362 13.4644 1.84766C14.0744 2.32629 14.507 2.95539 14.5161 3.69336H14.5171V8.53516C14.0843 8.32076 13.6108 8.17679 13.1108 8.11816C13.1831 7.96848 13.2162 7.82856 13.2163 7.70312V5.76758C12.6269 6.16618 11.8739 6.47995 11.0317 6.7002C10.0602 6.95423 8.96896 7.08494 7.8667 7.08496C6.76461 7.08493 5.67411 6.95415 4.70264 6.7002C3.85994 6.48006 3.10694 6.1662 2.51709 5.76758V7.70312L2.521 7.78418C2.56374 8.19554 2.93361 8.74414 3.91357 9.23145C4.9281 9.73585 6.35004 10.0371 7.8667 10.0371C8.26373 10.0371 8.6543 10.0141 9.03271 9.97461C8.75596 10.3799 8.54664 10.8349 8.42041 11.3232C8.23666 11.3313 8.0518 11.3369 7.8667 11.3369C6.20108 11.3369 4.57025 11.01 3.33447 10.3955C3.04163 10.2499 2.76658 10.0836 2.51709 9.90039V11.6738C2.51728 12.1379 2.88589 12.7556 3.92236 13.292C4.93457 13.8157 6.35342 14.1289 7.8667 14.1289C8.12318 14.1289 8.37694 14.1161 8.62646 14.0986C8.82021 14.5535 9.08999 14.9682 9.41943 15.3271C8.91285 15.3934 8.39149 15.4287 7.8667 15.4287C6.19761 15.4287 4.56379 15.0869 3.32568 14.4463C2.11244 13.8185 1.21649 12.8562 1.21631 11.6738V3.76367C1.21595 3.74853 1.21438 3.733 1.21436 3.71777C1.21436 2.96917 1.65103 2.33053 2.26807 1.84668C2.88747 1.36112 3.73675 0.987685 4.70264 0.735352C5.67413 0.481376 6.76457 0.349636 7.8667 0.349609ZM7.8667 1.65039C6.86269 1.65042 5.88326 1.77028 5.03076 1.99316C4.17183 2.2176 3.50421 2.52956 3.06982 2.87012C2.65043 3.19909 2.52622 3.48898 2.51709 3.69336V3.74414C2.52719 3.94845 2.65185 4.23772 3.06982 4.56543C3.50425 4.90601 4.17172 5.21795 5.03076 5.44238C5.88326 5.66527 6.8627 5.78513 7.8667 5.78516C8.8707 5.78513 9.85015 5.66525 10.7026 5.44238C11.5611 5.21787 12.2286 4.9049 12.6626 4.56445C13.0982 4.22252 13.2163 3.9231 13.2163 3.71777L13.2104 3.63574C13.1818 3.43623 13.044 3.16941 12.6626 2.87012C12.2286 2.52957 11.5614 2.21773 10.7026 1.99316C9.85009 1.77025 8.8708 1.65041 7.8667 1.65039Z" fill="currentColor"></path><path d="M12.8936 10.0361L13.2061 10.5566C13.2296 10.5959 13.2651 10.6562 13.3027 10.707C13.3469 10.7666 13.4148 10.8431 13.5195 10.9023C13.6244 10.9617 13.725 10.9801 13.7988 10.9873C13.8619 10.9934 13.9318 10.9932 13.9775 10.9932H14.6162L14.8896 11.4502L14.5947 11.9443C14.5698 11.9859 14.5312 12.0483 14.5029 12.1084C14.4781 12.1611 14.4514 12.2312 14.4395 12.3164L14.4326 12.4072L14.4395 12.4971C14.4514 12.5825 14.4781 12.6532 14.5029 12.7061C14.5312 12.7661 14.5689 12.8287 14.5938 12.8701L14.8896 13.3633L14.6162 13.8213H13.9775C13.9318 13.8213 13.8619 13.821 13.7988 13.8271C13.7433 13.8326 13.6728 13.8442 13.5967 13.875L13.5195 13.9121C13.4148 13.9714 13.3469 14.0478 13.3027 14.1074C13.265 14.1583 13.2296 14.2186 13.2061 14.2578L12.8936 14.7783H12.3115L11.999 14.2578C11.9755 14.2186 11.9401 14.1583 11.9023 14.1074C11.8693 14.0628 11.823 14.0083 11.7578 13.959L11.6855 13.9121L11.6074 13.875C11.5316 13.8445 11.4615 13.8325 11.4062 13.8271C11.3432 13.821 11.2733 13.8213 11.2275 13.8213H10.5889L10.3135 13.3633L10.6104 12.8701C10.6352 12.8287 10.6739 12.7661 10.7021 12.7061C10.7352 12.6357 10.7724 12.534 10.7725 12.4072C10.7724 12.2804 10.7352 12.1788 10.7021 12.1084C10.6739 12.0483 10.6353 11.9859 10.6104 11.9443L10.3135 11.4502L10.5889 10.9932H11.2275C11.2733 10.9932 11.3432 10.9934 11.4062 10.9873C11.4801 10.9801 11.5808 10.9616 11.6855 10.9023C11.7903 10.843 11.8582 10.7666 11.9023 10.707C11.94 10.6562 11.9755 10.5959 11.999 10.5566L12.3115 10.0361H12.8936Z" stroke="currentColor" stroke-miterlimit="10"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-download-outline-regular"><path d="M8 1.95317V10.0469" stroke="currentColor"></path><path d="M4.25 6.29688L8 10.0469L11.75 6.29688" stroke="currentColor"></path><path d="M1.5 10.0469V13.158C1.5 13.3937 1.60536 13.6198 1.79289 13.7865C1.98043 13.9532 2.23478 14.0469 2.5 14.0469H13.5C13.7652 14.0469 14.0196 13.9532 14.2071 13.7865C14.3946 13.6198 14.5 13.3937 14.5 13.158V10.0469" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1.3" id="dsw-icon-settings-outline-medium"><path d="M8 9.75012C8.9665 9.75012 9.75 8.96662 9.75 8.00012C9.75 7.03362 8.9665 6.25012 8 6.25012C7.0335 6.25012 6.25 7.03362 6.25 8.00012C6.25 8.96662 7.0335 9.75012 8 9.75012Z" stroke="currentColor"></path><path d="M13.0107 7.79377C12.9505 7.89401 12.9205 7.94413 12.9205 7.99951C12.9205 8.0549 12.9505 8.10502 13.0106 8.20528L13.9849 9.83006C14.045 9.93029 14.0751 9.9804 14.0751 10.0358C14.0751 10.0911 14.045 10.1413 13.9849 10.2415L13.0037 11.8777C12.9468 11.9726 12.9184 12.0201 12.8725 12.0461C12.8267 12.072 12.7713 12.072 12.6607 12.072H10.6704C10.5598 12.072 10.5045 12.072 10.4586 12.098C10.4128 12.1239 10.3843 12.1714 10.3274 12.2662L9.33825 13.9142C9.28133 14.009 9.25287 14.0564 9.20703 14.0823C9.16118 14.1083 9.10588 14.1083 8.99529 14.1083H7.00486C6.89426 14.1083 6.83896 14.1083 6.79312 14.0823C6.74727 14.0564 6.71881 14.009 6.6619 13.9142L5.67273 12.2662C5.61581 12.1714 5.58735 12.1239 5.54151 12.098C5.49566 12.072 5.44036 12.072 5.32977 12.072H3.33945C3.2288 12.072 3.17347 12.072 3.12761 12.0461C3.08176 12.0201 3.0533 11.9726 2.9964 11.8777L2.0152 10.2415C1.9551 10.1413 1.92505 10.0911 1.92505 10.0358C1.92505 9.9804 1.9551 9.93029 2.0152 9.83006L2.98951 8.20528C3.04963 8.10502 3.07969 8.0549 3.07969 7.99951C3.07968 7.94413 3.04961 7.89401 2.98946 7.79377L2.01529 6.17011C1.95514 6.06987 1.92507 6.01975 1.92507 5.96437C1.92506 5.90899 1.95512 5.85886 2.01524 5.7586L2.9964 4.1224C3.0533 4.0275 3.08176 3.98005 3.12761 3.95408C3.17347 3.92811 3.2288 3.92811 3.33945 3.92811H5.32977C5.44036 3.92811 5.49566 3.92811 5.54151 3.90216C5.58735 3.87621 5.61581 3.82879 5.67273 3.73397L6.6619 2.08599C6.71881 1.99116 6.74727 1.94375 6.79312 1.9178C6.83896 1.89185 6.89426 1.89185 7.00486 1.89185H8.99529C9.10588 1.89185 9.16118 1.89185 9.20703 1.9178C9.25287 1.94375 9.28133 1.99116 9.33825 2.08599L10.3274 3.73397C10.3843 3.82879 10.4128 3.87621 10.4586 3.90216C10.5045 3.92811 10.5598 3.92811 10.6704 3.92811H12.6607C12.7713 3.92811 12.8267 3.92811 12.8725 3.95408C12.9184 3.98005 12.9468 4.0275 13.0037 4.1224L13.9849 5.7586C14.045 5.85886 14.0751 5.90899 14.0751 5.96437C14.0751 6.01975 14.045 6.06987 13.9849 6.17011L13.0107 7.79377Z" stroke="currentColor" stroke-miterlimit="10"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1.3" id="dsw-icon-personalization-outline-medium"><path d="M3.25 7.16357C3.20417 7.32247 3.17778 7.48993 3.17773 7.66357C3.17773 7.83698 3.20336 8.00486 3.24902 8.16357H1.85742V7.16357H3.25ZM14.1426 8.16357H6.71484C6.76052 8.00485 6.78613 7.837 6.78613 7.66357C6.78609 7.48991 6.75971 7.32249 6.71387 7.16357H14.1426V8.16357Z" fill="currentColor"></path><path d="M9.1377 11.9092C9.08596 12.0666 9.05668 12.2344 9.05664 12.4092C9.05664 12.5838 9.08606 12.7518 9.1377 12.9092H1.85742V11.9092H9.1377ZM14.1426 12.9092H12.1816C12.2332 12.7519 12.2617 12.5838 12.2617 12.4092C12.2617 12.2345 12.2333 12.0666 12.1816 11.9092H14.1426V12.9092Z" fill="currentColor"></path><path d="M9.1123 3.09106C9.06138 3.24865 9.03324 3.41653 9.0332 3.59106C9.0332 3.76549 9.06148 3.93355 9.1123 4.09106H1.85742V3.09106H9.1123ZM14.1426 4.09106H12.207C12.2578 3.93358 12.2861 3.76545 12.2861 3.59106C12.2861 3.41657 12.2579 3.24862 12.207 3.09106H14.1426V4.09106Z" fill="currentColor"></path><circle cx="4.97065" cy="7.66401" r="1.35151" stroke="currentColor"></circle><circle cx="10.6596" cy="12.4091" r="1.35151" stroke="currentColor"></circle><circle cx="10.6596" cy="3.59101" r="1.35151" stroke="currentColor"></circle></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1.3" id="dsw-icon-agent-preset-outline-medium"><path d="M7.99136 5.28105C8.87501 5.28105 9.59136 4.56471 9.59136 3.68105C9.59136 2.7974 8.87501 2.08105 7.99136 2.08105C7.1077 2.08105 6.39136 2.7974 6.39136 3.68105C6.39136 4.56471 7.1077 5.28105 7.99136 5.28105Z" stroke="currentColor"></path><path d="M3.94009 12.9417C4.82374 12.9417 5.54009 12.2254 5.54009 11.3417C5.54009 10.458 4.82374 9.7417 3.94009 9.7417C3.05643 9.7417 2.34009 10.458 2.34009 11.3417C2.34009 12.2254 3.05643 12.9417 3.94009 12.9417Z" stroke="currentColor"></path><path d="M12.0851 12.9417C12.9688 12.9417 13.6851 12.2254 13.6851 11.3417C13.6851 10.458 12.9688 9.7417 12.0851 9.7417C11.2015 9.7417 10.4851 10.458 10.4851 11.3417C10.4851 12.2254 11.2015 12.9417 12.0851 12.9417Z" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-close-outline-regular"><path d="M2.5 2.5L13.5 13.5" stroke="currentColor"></path><path d="M13.5 2.5L2.5 13.5" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-chevron-down-outline-regular"><path d="M4 6L7.29289 9.29289C7.68342 9.68342 8.31658 9.68342 8.70711 9.29289L12 6" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1" id="dsw-icon-chevron-up-outline-regular"><path d="M12 10L8.70711 6.70711C8.31658 6.31658 7.68342 6.31658 7.29289 6.70711L4 10" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1.3" id="dsw-icon-light-outline-medium"><path d="M8.00007 11.8117C10.1052 11.8117 11.8117 10.1052 11.8117 8.00007C11.8117 5.89499 10.1052 4.18848 8.00007 4.18848C5.89499 4.18848 4.18848 5.89499 4.18848 8.00007C4.18848 10.1052 5.89499 11.8117 8.00007 11.8117Z" stroke="currentColor"></path><path d="M13.3899 8H15.1499M11.8115 11.8115L13.0556 13.0556M8 13.3901V15.1501M4.18868 11.8115L2.94458 13.0556M2.6101 8H0.850098M4.18868 4.18856L2.94458 2.94446M8 2.6101V0.850098M11.8115 4.18856L13.0556 2.94446" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1.3" id="dsw-icon-dark-outline-medium"><path d="M14.1127 8.70663C14.2576 8.60602 14.4627 8.71355 14.4386 8.88834C14.2901 9.96567 13.8731 10.9912 13.2229 11.8692C12.479 12.8735 11.4613 13.6421 10.2917 14.0829C9.1222 14.5236 7.85038 14.6179 6.62865 14.3543C5.40692 14.0907 4.28709 13.4805 3.40332 12.5967C2.51955 11.7129 1.90931 10.5931 1.64572 9.37135C1.38212 8.14962 1.47635 6.87779 1.91711 5.70825C2.35787 4.5387 3.12647 3.52103 4.13083 2.77714C5.00878 2.12689 6.03433 1.70994 7.11166 1.5614C7.28645 1.5373 7.39397 1.74238 7.29337 1.88734C6.68703 2.76099 6.37885 3.81241 6.42313 4.88345C6.47392 6.11194 6.98471 7.27645 7.85413 8.14587C8.72355 9.01529 9.88805 9.52608 11.1166 9.57687C12.1876 9.62114 13.239 9.31296 14.1127 8.70663Z" stroke="currentColor"></path></symbol>
<symbol viewBox="0 0 16 16" fill="none" stroke-width="1.3" id="dsw-icon-followsystem-outline-medium"><path d="M13.5 2.5H2.5C1.94772 2.5 1.5 2.94772 1.5 3.5V11.5C1.5 12.0523 1.94772 12.5 2.5 12.5H13.5C14.0523 12.5 14.5 12.0523 14.5 11.5V3.5C14.5 2.94772 14.0523 2.5 13.5 2.5Z" stroke="currentColor"></path><path d="M5 14.5H11" stroke="currentColor"></path></symbol>
</defs></svg>`

function formatTokenStyle(overrides, mode) {
  return Object.entries(overrides)
    .map(([key, value]) => `${key}:${value[mode]}`)
    .join(';')
}

function buildHeroSvgSplatoon1(plazaDataUri) {
  return `<svg aria-hidden="true" class="splat-ui-hero__scene splat-ui-hero__scene--s1" viewBox="0 0 960 390" preserveAspectRatio="xMidYMin meet" fill="none">
  <defs>
    <pattern id="splat-s1-hatch-primary" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <line x1="0" y1="5" x2="10" y2="5" stroke="var(--splat-lime-solid, #ff8414)" stroke-width="2" />
    </pattern>
    <pattern id="splat-s1-dots-secondary" width="9" height="9" patternUnits="userSpaceOnUse">
      <circle cx="2.6" cy="2.6" r="1.7" fill="var(--splat-secondary, #1e46ff)" />
    </pattern>
    <linearGradient id="splat-s1-plaza-edge" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" />
      <stop offset=".93" stop-color="#ffffff" />
      <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>
    <mask id="splat-s1-plaza-mask">
      <rect x="30" y="0" width="900" height="300" fill="url(#splat-s1-plaza-edge)" />
    </mask>
    <linearGradient id="splat-s1-patch-fade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
      <stop offset="0.72" stop-color="#ffffff" stop-opacity="0.78" />
      <stop offset="1" stop-color="#ffffff" stop-opacity="0.2" />
    </linearGradient>
    <mask id="splat-s1-left-patch-mask">
      <rect x="70" y="240" width="190" height="130" fill="url(#splat-s1-patch-fade)" />
    </mask>
    <linearGradient id="splat-s1-screen-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#232942" />
      <stop offset="1" stop-color="#12141e" />
    </linearGradient>
    <linearGradient id="splat-s1-screen-glow" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="var(--splat-lime-solid, #ff8414)" />
      <stop offset="0.52" stop-color="#ffe119" />
      <stop offset="1" stop-color="var(--splat-secondary, #1e46ff)" />
    </linearGradient>
  </defs>
  <g class="splat-ui-hero__left-patch" mask="url(#splat-s1-left-patch-mask)">
    <path d="m108 264 34-6 18 2 44-7 36-5-7 22 4 14-8 24 3 14-9 18-38 5-22-2-42 7-35 4 7-21-5-14 9-23-4-13Z" fill="var(--splat-lime-solid, #ff8414)" opacity="0.14" />
    <path d="m108 264 34-6 18 2 44-7 36-5-7 22 4 14-8 24 3 14-9 18-38 5-22-2-42 7-35 4 7-21-5-14 9-23-4-13Z" fill="url(#splat-s1-hatch-primary)" opacity="0.38" />
    <path d="m118 308 5 11 12 2-9 8 2 12-10-6-11 6 3-12-9-8 12-2Z" fill="var(--splat-lime-solid, #ff8414)" opacity="0.86" />
  </g>
  <g fill="var(--splat-lime-solid, #ff8414)">
    <path d="M54 236c-12-3-22-11-18-18 4-7 13-3 20 3 6 5 11 2 9-7-3-11-11-24-2-28 9-4 14 14 21 20 8 6 14 2 17-9 2-9 9-12 13-6 4 6-2 15 5 20 10 7 32-1 54-4 46-7 92-3 134 5l-24 6 32 4c-38 3-74 10-112 20l26 4c-38 7-74 16-108 24-22 5-35 4-46 2-8-1-9 5-7 12 3 9-7 13-13 5-4-6-3-14-8-17-6-3-14 7-22 3-7-4-2-10 5-14 6-3 5-7-1-9-9-2-20 1-21-5-1-6 10-7 18-6 6 1 6-4 1-7Z" />
    <path d="M226 232l44-4-12 7-36 3Z" />
    <path d="M240 248l52-6-16 8-40 4Z" />
    <path d="M40 202c-8-2-16-8-12-14 4-6 14 0 18 6 3 5 0 9-6 8ZM28 246c-5 4-13 3-14-2-1-6 7-8 12-6 5 1 6 5 2 8Z" />
    <path d="M62 276c5-4 12-2 12 3 0 5-6 9-11 7-5-2-5-7-1-10Z" />
    <circle cx="94" cy="296" r="3.4" />
  </g>
  <image class="splat-ui-hero__city" href="${plazaDataUri}" x="30" y="0" width="900" height="300" mask="url(#splat-s1-plaza-mask)" />
  <g fill="var(--splat-secondary, #1e46ff)">
    <path d="M518 286c62-16 124-28 184-32 34-2 58-14 84-16 16-1 25-6 20-16-4-9-15-15-9-21 7-6 18 8 25 13 9 7 18 5 31-5 21-16 54-37 63-27 8 10-25 30-39 45-9 10-4 15 9 11 16-4 34-16 41-9 9 9-14 21-32 24-13 2-18 8-8 14 10 6 28 7 25 16-4 11-26-3-38-3-13 0-15 8-11 17 4 9-6 12-12 3-7-10-11-17-25-16-20 1-37 8-56 4-20-3-30-8-54-2-54 12-112 16-168 16-22 0-42 1-58-2l42-11-28 1Z" />
    <path d="M918 174c3-9 12-18 18-13 6 5-4 16-11 18-6 2-8-1-7-5ZM924 228c7-4 18-6 19 1 1 6-11 10-16 8-6-2-7-6-3-9ZM906 284c8 1 18 8 14 14-5 6-14-2-17-7-3-4-1-7 3-7Z" />
    <path d="M939 148c3-6 10-10 13-6 4 4-3 12-9 13-5 1-6-3-4-7Z" />
    <circle cx="937" cy="264" r="2.8" />
  </g>
  <g transform="translate(429 235)">
    <rect x="0" y="0" width="102" height="47" rx="3.5" fill="#121318" />
    <rect x="2" y="2" width="98" height="43" rx="2.2" fill="url(#splat-s1-screen-bg)" stroke="#f6f3e8" stroke-width="1.4" stroke-opacity="0.52" />
    <rect x="5" y="4.5" width="92" height="2.2" rx="1" fill="url(#splat-s1-screen-glow)" opacity="0.9" />
    <path d="M6 31h50l-4 10H6Z" fill="var(--splat-lime-solid, #ff8414)" />
    <path d="M59 31h37v10H55Z" fill="var(--splat-secondary, #1e46ff)" />
    <path d="m56 30-4 12" stroke="#ffe119" stroke-width="2.6" stroke-linecap="round" />
    <text x="50" y="26.5" text-anchor="middle" class="splat-ui-hero__billboard-text splat-ui-hero__billboard-text--s1">01</text>
    <circle cx="14" cy="17.5" r="2.6" fill="var(--splat-lime-solid, #ff8414)" />
    <circle cx="88" cy="17.5" r="2.6" fill="var(--splat-secondary, #1e46ff)" />
  </g>
  <g transform="translate(-12 24) rotate(-5.5 178 28)">
    <path d="m84 2 254 3-4 44-254 4 4-15-4-8 4-10Z" fill="var(--splat-lime-solid, #ff8414)" />
    <path d="M80 8h252l-5 12 4 7-4 9 3 18H80l4-13-4-8 4-9-3-7Z" class="splat-ui-hero__tape" />
    <path d="M80 8h15l1 46H80l4-13-4-8 4-9-3-7Z" fill="var(--splat-secondary, #1e46ff)" />
    <rect x="97" y="8" width="5" height="46" fill="var(--splat-lime-solid, #ff8414)" />
    <text x="216" y="39" text-anchor="middle" class="splat-ui-hero__tape-text">INKOPOLIS <tspan class="splat-ui-hero__tape-accent">PLAZA</tspan></text>
  </g>
  <g class="splat-ui-hero__stickers" transform="translate(0 144)">
    <rect x="758" y="106" width="84" height="72" fill="url(#splat-s1-dots-secondary)" opacity="0.68" transform="rotate(-6 800 142)" />
    <path d="m804 98 8 23 24 2-19 16 6 23-19-12-20 12 6-23-19-16 24-2Z" fill="currentColor" stroke="var(--splat-paper-warm, #f6f3e8)" stroke-width="3.2" stroke-linejoin="round" />
    <path d="m804 114 3.5 9.5 10.5 1-8 7 2.5 10-8.5-5-8.5 5 2.5-10-8-7 10.5-1Z" fill="var(--splat-lime-solid, #ff8414)" />
  </g>
  <g fill="var(--splat-secondary, #1e46ff)">
    <path d="M56 78c-5-4-8-12-3-16 5-4 14 2 14 9 0 6-6 10-11 7ZM882 76c-8-3-12-10-8-17 5-10 25-18 30-11 4 7-5 24-13 28-3 2-6 2-9 0Z" />
    <circle cx="44" cy="92" r="2.8" />
    <ellipse cx="914" cy="42" rx="4.8" ry="2.8" transform="rotate(-40 914 42)" />
    <circle cx="870" cy="88" r="3" />
  </g>
  <g fill="var(--splat-lime-solid, #ff8414)">
    <path d="M895 304c-4-4-2-12 4-19 7-7 16-13 20-9 5 5-1 21-8 27-6 5-12 5-16 1Z" />
    <ellipse cx="924" cy="267" rx="4.5" ry="2.8" transform="rotate(-48 924 267)" />
  </g>
</svg>`
}

function buildComposerMarkup({ value = '', placeholder = '描述你想要构建的内容，/ 调用指令，@ 文件或对话', focused = false, compact = false } = {}) {
  const focusClass = focused ? ' is-demo-focused' : ''
  return `<div class="GRgSLq_card${focusClass}" data-composer-card="true" tabindex="-1">
    <div class="GRgSLq_scroll" data-input-scroll="true">
      <div class="GRgSLq_grow">
        <div class="GRgSLq_input" data-composer-input="true" contenteditable="true" role="textbox" aria-label="给 DeepSeek 发送消息">${value}</div>
        ${value ? '' : `<div class="GRgSLq_placeholder" data-composer-placeholder="true">${placeholder}</div>`}
      </div>
    </div>
    <div class="GRgSLq_row">
      <div class="GRgSLq_tools">
        <button type="button" class="GRgSLq_add" aria-label="添加">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 3.5v9M3.5 8h9" stroke-linecap="round"></path></svg>
        </button>
        <button type="button" aria-haspopup="menu" aria-expanded="false" class="_root_1p5el_1" style="display:inline-flex;align-items:center;gap:6px;background:transparent;border:none;padding:0 8px;cursor:pointer">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><path d="M6.6 2.15c.9-.34 1.9-.34 2.8 0l4.52 1.7v3.27c0 4.49-3.37 6.48-5.92 7.46-2.56-.98-5.93-2.97-5.93-7.46V3.84l4.53-1.7Z" stroke-linejoin="round"></path><path d="M8 4.6v4.6M8 10.8v.9" stroke-linecap="round"></path></svg>
          ${compact ? '' : '<span>工作区内修改</span>'}
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m4 6 4 4 4-4" stroke-linecap="round" stroke-linejoin="round"></path></svg>
        </button>
      </div>
      <div class="GRgSLq_trailing">
        <div class="GRgSLq_standardControls">
          <button type="button" class="_9r0rkG_trigger" aria-haspopup="menu" aria-expanded="false">
            <svg width="15" height="15" data-icon="dsw-icon-data-outline-regular" aria-hidden="true"><use href="#dsw-icon-data-outline-regular"></use></svg>
            ${compact ? '' : '<span class="_9r0rkG_triggerLabel">DeepSeek V3.2</span><span class="_9r0rkG_triggerEffort">Medium</span>'}
            <svg class="_9r0rkG_chevron" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m4 6 4 4 4-4" stroke-linecap="round" stroke-linejoin="round"></path></svg>
          </button>
        </div>
        <button type="button" class="GRgSLq_primary" aria-label="发送" style="position:relative">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M8 12.5V3.5M4 7.5l4-4 4 4" stroke-linecap="round" stroke-linejoin="round"></path></svg>
        </button>
      </div>
    </div>
  </div>`
}

function buildSidebarMarkup() {
  return `<div class="wtg9ga_root wtg9ga_quietBars" style="width:280px;height:100%">
    <div class="wtg9ga_logoRow" data-window-drag="true">
      <button type="button" class="wtg9ga_brand wtg9ga_wide" aria-label="新建会话">
        <span class="wtg9ga_brandIdentity" aria-hidden="true">
          <span class="wtg9ga_brandMark"><div data-slot="sidebar.brand.mark" style="display:contents"><svg aria-hidden="true" class="splat-ui-brand__mark" width="24" height="24"></svg></div></span>
          <span class="wtg9ga_brandName"><div data-slot="sidebar.brand.name" style="display:contents"><span class="splat-ui-brand__name"><strong>SPLAT-STREET</strong><small><span>INKOPOLIS · 01</span><i class="splat-ui-brand__stripes" aria-hidden="true"></i></small></span></div></span>
        </span>
      </button>
      <button data-sidebar-toggle="true" type="button" class="wtg9ga_iconButton wtg9ga_toggle" aria-label="收起侧边栏">
        <svg width="16" height="16" class="wtg9ga_panelIcon" data-icon="dsw-icon-panel-left-outline-regular" aria-hidden="true"><use href="#dsw-icon-panel-left-outline-regular"></use></svg>
      </button>
    </div>
    <button type="button" class="wtg9ga_newSession" aria-label="新建会话">
      <span class="wtg9ga_newSessionLabelMask"><span class="wtg9ga_newSessionContent"><svg width="14" height="14" data-icon="dsw-icon-new-chat-outline-medium" aria-hidden="true"><use href="#dsw-icon-new-chat-outline-medium"></use></svg><span class="wtg9ga_newSessionLabel wtg9ga_wide">新会话</span></span></span>
    </button>
    <nav class="wtg9ga_panelList" aria-label="全局面板">
      <button type="button" class="wtg9ga_panelRow" aria-label="插件"><span class="wtg9ga_panelGlyph" aria-hidden="true"><svg width="16" height="16" data-icon="dsw-icon-plugin-pinwheel-outline-regular" aria-hidden="true"><use href="#dsw-icon-plugin-pinwheel-outline-regular"></use></svg></span><span class="wtg9ga_panelTitle wtg9ga_wide">插件</span></button>
      <button type="button" class="wtg9ga_panelRow" aria-label="自动化任务"><span class="wtg9ga_panelGlyph" aria-hidden="true"><svg width="16" height="16" data-icon="dsw-icon-clock-outline-regular" aria-hidden="true"><use href="#dsw-icon-clock-outline-regular"></use></svg></span><span class="wtg9ga_panelTitle wtg9ga_wide">自动化任务</span></button>
      <button type="button" class="wtg9ga_panelRow" aria-label="更多"><span class="wtg9ga_panelGlyph" aria-hidden="true"><svg width="16" height="16" data-icon="dsw-icon-apps-add-outline-regular" aria-hidden="true"><use href="#dsw-icon-apps-add-outline-regular"></use></svg></span><span class="wtg9ga_panelTitle wtg9ga_wide">更多</span></button>
    </nav>
    <div class="wtg9ga_regionArea">
      <div class="GAkraW_root">
        <div class="GAkraW_sectionHeader">
          <span class="GAkraW_sectionLabel GAkraW_wide">工作区</span>
          <div class="GAkraW_searchSlot"><div class="GAkraW_search"><button type="button" class="GAkraW_searchButton" aria-label="搜索会话"><svg width="14" height="14" data-icon="dsw-icon-search-outline-regular" aria-hidden="true"><use href="#dsw-icon-search-outline-regular"></use></svg></button><input class="GAkraW_searchInput" type="text" placeholder="搜索会话名称" tabindex="-1" value=""></div></div>
          <div class="GAkraW_headerActions">
            <button type="button" class="GAkraW_iconButton GAkraW_wide" aria-label="视图选项"><svg width="16" height="16" data-icon="dsw-icon-sliders-two-outline-regular" aria-hidden="true"><use href="#dsw-icon-sliders-two-outline-regular"></use></svg></button>
            <button type="button" class="GAkraW_iconButton" aria-label="添加工作区"><svg width="16" height="16" data-icon="dsw-icon-project-add-outline-regular" aria-hidden="true"><use href="#dsw-icon-project-add-outline-regular"></use></svg></button>
          </div>
        </div>
        <div class="GAkraW_listArea">
          <div class="GAkraW_treeBody GAkraW_wide">
            <div class="GAkraW_list" role="tree" aria-label="会话">
              <div class="GAkraW_groupSection" style="--dsh-workspace-indent:0px">
                <span class="_root_bgejw_3"><div class="wnFoaW_projectRow" role="treeitem" aria-expanded="true"><span class="wnFoaW_slot wnFoaW_folder wnFoaW_folderActive"><svg width="16" height="16" data-icon="dsw-icon-folder-open-regular" aria-hidden="true"><use href="#dsw-icon-folder-open-regular"></use></svg></span><span class="wnFoaW_slot wnFoaW_chevron"><svg width="14" height="14" class="wnFoaW_arrow wnFoaW_arrowOpen" data-icon="dsw-icon-triangle-right-fill-regular" aria-hidden="true"><use href="#dsw-icon-triangle-right-fill-regular"></use></svg></span><span class="wnFoaW_projectText"><span class="wnFoaW_title">尚兴广场工作室</span></span></div></span>
                <span class="_root_bgejw_3"><div class="wnFoaW_sessionRow wnFoaW_selected" role="treeitem" aria-selected="true"><span class="wnFoaW_slot"></span><span class="wnFoaW_title">新会话</span></div></span>
                <span class="_root_bgejw_3"><div class="wnFoaW_sessionRow" role="treeitem" aria-selected="false"><span class="wnFoaW_slot"></span><span class="wnFoaW_title">橙蓝阵营主题调校</span><span class="wnFoaW_rowResting"><span class="wnFoaW_time wnFoaW_timestamp">3分钟</span></span></div></span>
                <span class="_root_bgejw_3"><div class="wnFoaW_sessionRow" role="treeitem" aria-selected="false"><span class="wnFoaW_slot"></span><span class="wnFoaW_title">Splatfest 夜战</span><span class="wnFoaW_rowResting"><span class="wnFoaW_time wnFoaW_timestamp">24分钟</span></span></div></span>
                <span class="_root_bgejw_3"><div class="wnFoaW_sessionRow" role="treeitem" aria-selected="false"><span class="wnFoaW_slot"></span><span class="wnFoaW_title">大鲶鱼海螺塔 Hero</span><span class="wnFoaW_rowResting"><span class="wnFoaW_time wnFoaW_timestamp">1小时</span></span></div></span>
                <span class="_root_bgejw_3"><div class="wnFoaW_sessionRow" role="treeitem" aria-selected="false"><span class="wnFoaW_slot"></span><span class="wnFoaW_title">发布前兼容验收</span><span class="wnFoaW_rowResting"><span class="wnFoaW_time wnFoaW_timestamp">3小时</span></span></div></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="wtg9ga_footArea">
      <div class="wtg9ga_settingsArea">
        <div class="AnXs9G_triggerRow">
          <div class="_5Qcc8a_root" data-inset="false">
            <button type="button" class="_5Qcc8a_trigger" data-collapsed="false" data-signed-out="true" aria-label="账号菜单">
              <svg width="14" height="14" data-icon="dsw-icon-ellipsis-outline-medium" aria-hidden="true"><use href="#dsw-icon-ellipsis-outline-medium"></use></svg>
              <span class="_5Qcc8a_label">更多</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>`
}

function buildHtmlDocument({ title, side, mode, tokens, pluginCss = [], extraCss = '', bodyHtml }) {
  const pluginLinks = pluginCss.map((name) => `<link rel="stylesheet" href="/__css__/plugins/${name}.css">`).join('\n')
  const darkAttr = mode === 'dark' ? ' data-ds-dark-theme=""' : ''
  return `<!DOCTYPE html>
<html lang="zh-CN" data-dsh-splat-ui-skin="active" data-splat-edition="splatoon1" data-splat-s1-side="${side}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="/__css__/dsh.css">
<link rel="stylesheet" href="/__css__/theme-base.css">
${pluginLinks}
<link rel="stylesheet" href="/__s1_skin__.css">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; }
  ${extraCss}
</style>
</head>
<body${darkAttr} style="${formatTokenStyle(tokens, mode)};--splat-canvas-veil:0.12">
${SIDEBAR_ICONS_SVG}
${bodyHtml}
</body>
</html>`
}

function buildWorkspacePage({ side, mode, tokens, plazaDataUri }) {
  const heroSvg = buildHeroSvgSplatoon1(plazaDataUri)
  return buildHtmlDocument({
    title: `S1 Workspace (${side} ${mode})`,
    side,
    mode,
    tokens,
    pluginCss: ['layout', 'sidebar', 'workspace', 'settings-general', 'settings-account', 'conversation', 'chat', 'model-selection'],
    extraCss: `
      .s1-app-frame { height: 100vh; grid-template-columns: 280px minmax(0, 1fr); }
      .s1-hero-center {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        padding: 0 32px 24px;
        gap: 18px;
      }
      .s1-hero-wrap { width: min(760px, 100%); margin: 0 auto; }
      .s1-composer-wrap {
        width: min(760px, 100%);
        margin: 0 auto;
        --dsh-composer-card-max-width: 760px;
        --dsh-composer-side-clearance: 0px;
      }
      .s1-top-corner {
        position: absolute;
        top: 14px;
        right: 18px;
        z-index: 4;
        color: var(--dsw-alias-label-tertiary);
        opacity: 0.72;
      }
      .s1-workspace-row {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 0 6px 8px;
        color: var(--dsw-alias-label-secondary);
        font-size: 13px;
        font-weight: 600;
      }
      .s1-workspace-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
    `,
    bodyHtml: `
      <div class="mP3x-q_frame s1-app-frame">
        <div class="mP3x-q_sidebarCol">${buildSidebarMarkup()}</div>
        <div class="mP3x-q_centerCol">
          <div class="mP3x-q_mainPanel">
            <div class="an3WzG_root" data-phase="hero">
              <div class="s1-top-corner" aria-hidden="true">
                <svg width="16" height="16" data-icon="dsw-icon-panel-left-outline-regular"><use href="#dsw-icon-panel-left-outline-regular"></use></svg>
              </div>
              <div class="s1-hero-center">
                <div class="s1-hero-wrap">
                  <div class="WOwLGG_headline" id="s1-hero-target">
                    <span class="WOwLGG_fishHitbox">
                      <div data-slot="" style="display:contents">
                        <span class="splat-ui-hero__brand">${heroSvg}</span>
                      </div>
                    </span>
                    <span class="WOwLGG_titleGroup">
                      <span>探索未至之境</span>
                      <span class="WOwLGG_previewBadge">预览版</span>
                    </span>
                  </div>
                </div>
                <div class="s1-composer-wrap">
                  <div class="s1-workspace-row">
                    <span class="s1-workspace-pill">
                      <svg width="14" height="14" data-icon="dsw-icon-folder-open-regular"><use href="#dsw-icon-folder-open-regular"></use></svg>
                      尚兴广场工作室
                      <svg width="11" height="11" data-icon="dsw-icon-chevron-down-outline-regular"><use href="#dsw-icon-chevron-down-outline-regular"></use></svg>
                    </span>
                    <span class="s1-workspace-pill">
                      <svg width="14" height="14" data-icon="dsw-icon-agent-preset-outline-medium"><use href="#dsw-icon-agent-preset-outline-medium"></use></svg>
                      标准模式
                      <svg width="11" height="11" data-icon="dsw-icon-chevron-down-outline-regular"><use href="#dsw-icon-chevron-down-outline-regular"></use></svg>
                    </span>
                  </div>
                  <div class="GRgSLq_root GRgSLq_hero">
                    ${buildComposerMarkup()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `,
  })
}

function buildInputMenuBlueLightPage({ tokens }) {
  return buildHtmlDocument({
    title: 'S1 Input Menu (blue light)',
    side: 'blue',
    mode: 'light',
    tokens,
    pluginCss: ['conversation', 'input-trigger', 'model-selection'],
    extraCss: `
      html[data-dsh-splat-ui-skin] { --splat-corner-left-inset: -16px; --splat-corner-grain-inset: 0px; }
      .s1-menu-stage {
        height: 100vh;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        padding: 20px 26px;
      }
      .s1-menu-stack {
        width: 100%;
        max-width: 608px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        --dsh-composer-card-max-width: 608px;
        --dsh-composer-side-clearance: 0px;
      }
      .pc3rQa_menu {
        position: relative !important;
        bottom: auto !important;
        left: auto !important;
        right: auto !important;
        width: 100% !important;
        max-height: 430px !important;
      }
      .is-demo-focused {
        box-shadow:
          inset 0 0 0 4px var(--splat-paper),
          inset 0 0 0 6px var(--splat-composer-rule),
          0 0 0 3px var(--splat-lime),
          4px 7px 0 var(--splat-composer-shadow),
          0 14px 24px rgba(18, 18, 18, 0.12) !important;
      }
      .s1-slash-caret {
        display: inline-block;
        width: 2px;
        height: 18px;
        margin-left: 1px;
        vertical-align: -3px;
        background: var(--splat-lime);
      }
    `,
    bodyHtml: `
      <main class="s1-menu-stage">
        <div class="s1-menu-stack">
          <div data-trigger-menu="" data-menu-material="translucent" class="_surface_1w4el_1 pc3rQa_menu" data-overflow-below="true">
            <div aria-hidden="true" class="_material_1w4el_21"></div>
            <div class="pc3rQa_viewport" role="listbox" aria-label="触发候选建议" aria-activedescendant="dsh-slash-option-command-0">
              <div class="pc3rQa_sectionTitle" role="presentation">添加</div>
              <button id="dsh-slash-option-command-0" type="button" role="option" aria-selected="true" class="pc3rQa_item pc3rQa_active">
                <span class="pc3rQa_itemIcon" aria-hidden="true"><svg width="14" height="14" data-icon="dsw-icon-paperclip-outline-regular"><use href="#dsw-icon-paperclip-outline-regular"></use></svg></span>
                <span class="pc3rQa_itemName">文件</span>
                <span class="pc3rQa_itemAlias">file</span>
              </button>
              <button id="dsh-slash-option-command-1" type="button" role="option" aria-selected="false" class="pc3rQa_item">
                <span class="pc3rQa_itemIcon" aria-hidden="true"><svg width="14" height="14" data-icon="dsw-icon-goal-outline-regular"><use href="#dsw-icon-goal-outline-regular"></use></svg></span>
                <span class="pc3rQa_itemName">目标</span>
                <span class="pc3rQa_itemAlias">goal</span>
                <span class="pc3rQa_itemDescription">设置或查看长期任务目标</span>
              </button>
              <button id="dsh-slash-option-command-2" type="button" role="option" aria-selected="false" class="pc3rQa_item">
                <span class="pc3rQa_itemIcon" aria-hidden="true"><svg width="14" height="14" data-icon="dsw-icon-plan-outline-regular"><use href="#dsw-icon-plan-outline-regular"></use></svg></span>
                <span class="pc3rQa_itemName">计划</span>
                <span class="pc3rQa_itemAlias">plan</span>
                <span class="pc3rQa_itemDescription">进入或退出计划模式</span>
              </button>
              <button id="dsh-slash-option-command-3" type="button" role="option" aria-selected="false" class="pc3rQa_item">
                <span class="pc3rQa_itemIcon" aria-hidden="true"><svg width="14" height="14" data-icon="dsw-icon-paper-plane-outline-regular"><use href="#dsw-icon-paper-plane-outline-regular"></use></svg></span>
                <span class="pc3rQa_itemName">反馈</span>
                <span class="pc3rQa_itemAlias">feedback</span>
                <span class="pc3rQa_itemDescription">发送关于当前会话的反馈</span>
              </button>
              <div class="pc3rQa_sectionTitle" role="presentation">指令</div>
              <button id="dsh-slash-option-command-4" type="button" role="option" aria-selected="false" class="pc3rQa_item">
                <span class="pc3rQa_itemIcon" aria-hidden="true"><svg width="14" height="14" data-icon="dsw-icon-compact-outline-regular"><use href="#dsw-icon-compact-outline-regular"></use></svg></span>
                <span class="pc3rQa_itemName">压缩</span>
                <span class="pc3rQa_itemAlias">compact</span>
                <span class="pc3rQa_itemDescription">压缩以上对话内容</span>
              </button>
              <button id="dsh-slash-option-command-5" type="button" role="option" aria-selected="false" class="pc3rQa_item">
                <span class="pc3rQa_itemIcon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1"><path d="M6.6 2.15c.9-.34 1.9-.34 2.8 0l4.52 1.7v3.27c0 4.49-3.37 6.48-5.92 7.46-2.56-.98-5.93-2.97-5.93-7.46V3.84l4.53-1.7Z" stroke-linejoin="round"></path><path d="M8 4.4v5.5M8 10.8v1"></path></svg></span>
                <span class="pc3rQa_itemName">权限</span>
                <span class="pc3rQa_itemAlias">permission</span>
                <span class="pc3rQa_itemDescription">切换权限预设（沙箱模式与审批策略）</span>
              </button>
              <button id="dsh-slash-option-command-6" type="button" role="option" aria-selected="false" class="pc3rQa_item">
                <span class="pc3rQa_itemIcon" aria-hidden="true"><svg width="14" height="14" data-icon="dsw-icon-data-outline-regular"><use href="#dsw-icon-data-outline-regular"></use></svg></span>
                <span class="pc3rQa_itemName">模型</span>
                <span class="pc3rQa_itemAlias">model</span>
                <span class="pc3rQa_itemDescription">选择本会话使用的模型</span>
              </button>
              <button id="dsh-slash-option-command-7" type="button" role="option" aria-selected="false" class="pc3rQa_item">
                <span class="pc3rQa_itemIcon" aria-hidden="true"><svg width="14" height="14" data-icon="dsw-icon-download-outline-regular"><use href="#dsw-icon-download-outline-regular"></use></svg></span>
                <span class="pc3rQa_itemName">下载日志</span>
                <span class="pc3rQa_itemAlias">export</span>
                <span class="pc3rQa_itemDescription">将当前会话内容导出为 ZIP</span>
              </button>
            </div>
          </div>
          ${buildComposerMarkup({ value: '/<span class="s1-slash-caret"></span>', focused: true })}
        </div>
      </main>
    `,
  })
}

function buildAppearancePanelPage({ side, tokens }) {
  const isOrange = side === 'orange'
  return buildHtmlDocument({
    title: `S1 Appearance (${side})`,
    side,
    mode: 'light',
    tokens,
    pluginCss: [],
    extraCss: `
      html[data-dsh-splat-ui-skin] { --splat-corner-left-inset: -16px; --splat-corner-grain-inset: 0px; }
      .s1-appearance-stage {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px 24px;
      }
      .s1-appearance-shell {
        width: 100%;
        max-width: 660px;
        display: flex;
        justify-content: center;
      }
      .splat-ui-appearance {
        width: 100%;
        margin: 0 auto;
      }
    `,
    bodyHtml: `
      <main class="s1-appearance-stage">
        <div class="s1-appearance-shell">
          <section class="splat-ui-appearance" style="--splat-appearance-draft: 0.12;">
            <h3>墨街外观</h3>
            <p>墨度越高，画布纹样越浓；调低墨度，长内容更容易阅读。</p>
            <div class="splat-ui-appearance__preview" role="img" aria-label="画布浓度预览，当前 50%">
              <div class="splat-ui-appearance__preview-sheet">
                <strong>SPLAT-STREET</strong>
                <span>尚兴广场 · 橙蓝开战，涂满街头。</span>
              </div>
              <small class="splat-ui-appearance__preview-tag">尚兴 01</small>
            </div>
            <fieldset class="splat-ui-appearance__edition" aria-label="主题样式">
              <span class="splat-ui-appearance__edition-title">主题样式</span>
              <p class="splat-ui-appearance__edition-hint">切换斯普拉遁世代主题，广场插画、配色与街头细节同步切换。</p>
              <fieldset class="splat-ui-appearance__edition-options" aria-label="主题样式选项">
                <button type="button" class="splat-ui-appearance__preset splat-ui-appearance__edition-card" aria-pressed="false">
                  <span class="splat-ui-appearance__edition-head">
                    <span class="splat-ui-appearance__swatch-pair" aria-hidden="true">
                      <i class="splat-ui-appearance__swatch" style="background:#1edc00"></i>
                      <i class="splat-ui-appearance__swatch" style="background:#ff2d8a"></i>
                    </span>
                    斯普拉遁 2
                  </span>
                  <small>潮色广场 · 绿/粉</small>
                </button>
                <button type="button" class="splat-ui-appearance__preset splat-ui-appearance__edition-card" aria-pressed="true">
                  <span class="splat-ui-appearance__edition-head">
                    <span class="splat-ui-appearance__swatch-pair" aria-hidden="true">
                      <i class="splat-ui-appearance__swatch" style="background:#ff8414"></i>
                      <i class="splat-ui-appearance__swatch" style="background:#1e46ff"></i>
                    </span>
                    斯普拉遁 1
                  </span>
                  <small>尚兴广场 · 橙/蓝</small>
                </button>
              </fieldset>
            </fieldset>
            <fieldset class="splat-ui-appearance__presets" aria-label="外观预设">
              <button type="button" aria-pressed="false" class="splat-ui-appearance__preset">纸白<small>20%</small></button>
              <button type="button" aria-pressed="true" class="splat-ui-appearance__preset">均衡<small>50%</small></button>
              <button type="button" aria-pressed="false" class="splat-ui-appearance__preset">涂地<small>100%</small></button>
            </fieldset>
            <div class="splat-ui-appearance__custom">
              <label class="splat-ui-appearance__slider">
                <span class="splat-ui-appearance__slider-title">自定义</span>
                <output class="splat-ui-appearance__slider-value">50%</output>
                <input type="range" min="0" max="100" step="1" value="50" aria-label="画布墨度" style="--splat-slider-progress: 50%;">
              </label>
              <span class="splat-ui-appearance__custom-hint">拖动微调画布墨度</span>
            </div>
            <fieldset class="splat-ui-appearance__green" aria-label="对战阵营">
              <span class="splat-ui-appearance__green-title">对战阵营</span>
              <p class="splat-ui-appearance__green-hint">切换斯普拉遁 1 主场墨色，按钮、泼墨与贴纸即时对调。</p>
              <fieldset class="splat-ui-appearance__edition-options" aria-label="阵营选项">
                <button type="button" class="splat-ui-appearance__preset splat-ui-appearance__edition-card" aria-pressed="${isOrange ? 'true' : 'false'}">
                  <span class="splat-ui-appearance__edition-head">
                    <span class="splat-ui-appearance__swatch-pair" aria-hidden="true">
                      <i class="splat-ui-appearance__swatch" style="background:#ff8414"></i>
                      <i class="splat-ui-appearance__swatch" style="background:#1e46ff"></i>
                    </span>
                    橙方主场
                  </span>
                  <small>活力橙 × 钴蓝</small>
                </button>
                <button type="button" class="splat-ui-appearance__preset splat-ui-appearance__edition-card" aria-pressed="${isOrange ? 'false' : 'true'}">
                  <span class="splat-ui-appearance__edition-head">
                    <span class="splat-ui-appearance__swatch-pair" aria-hidden="true">
                      <i class="splat-ui-appearance__swatch" style="background:#2558ff"></i>
                      <i class="splat-ui-appearance__swatch" style="background:#ff8414"></i>
                    </span>
                    蓝方主场
                  </span>
                  <small>钴蓝 × 活力橙</small>
                </button>
              </fieldset>
            </fieldset>
          </section>
        </div>
      </main>
    `,
  })
}

function buildDiffDarkPage({ tokens }) {
  return buildHtmlDocument({
    title: 'S1 Deliverables Diff (orange dark)',
    side: 'orange',
    mode: 'dark',
    tokens,
    pluginCss: ['deliverables'],
    extraCss: `
      html[data-dsh-splat-ui-skin] { --splat-corner-left-inset: -16px; --splat-corner-grain-inset: 0px; }
      .s1-diff-stage {
        height: 100vh;
        display: grid;
        place-items: center;
        padding: 24px 28px;
      }
      .s1-diff-paper {
        width: 100%;
        max-width: 820px;
        border-radius: 14px;
        overflow: hidden;
      }
      ._0cITKW_root {
        border-radius: 14px;
        border: 1.5px solid var(--splat-diff-dark-border);
        overflow: hidden;
      }
      ._0cITKW_header {
        display: flex;
        align-items: center;
        padding: 12px 16px;
        font-size: 13px;
        font-weight: 700;
        border-bottom: 1px solid var(--splat-diff-dark-divider);
      }
      ._0cITKW_sideLine {
        padding-block: 3px;
        font-size: 12.5px;
        line-height: 20px;
      }
      ._0cITKW_hunkHeader {
        padding: 6px 12px;
        font-size: 12px;
      }
    `,
    bodyHtml: `
      <main class="s1-diff-stage">
        <div class="s1-diff-paper">
          <div class="_0cITKW_root">
            <div class="_0cITKW_header">
              <span style="color:var(--dsw-alias-label-primary)">src/tokens.ts · Splatfest Deep Indigo</span>
              <span class="_0cITKW_note" style="margin-left:auto;padding:0;color:var(--dsw-alias-brand-primary)">+14 −6</span>
            </div>
            <div class="_0cITKW_body" data-review-view="split">
              <div class="_0cITKW_columns">
                <div class="_0cITKW_column" data-diff-side="left">
                  <section class="_0cITKW_hunk">
                    <div class="_0cITKW_hunkHeader" data-diff-hunk-header="">@@ -112,11 +112,14 @@ export function buildS1Tokens</div>
                    <div class="_0cITKW_sideLine _0cITKW_context" data-diff-line="context">
                      <span class="_0cITKW_number">112</span>
                      <span class="_0cITKW_text" data-diff-code=""><span style="color:var(--shiki-token-keyword)">const</span> <span style="color:var(--shiki-token-constant)">SURFACE_DARK</span> = {</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_del" data-diff-line="del">
                      <span class="_0cITKW_number">113</span>
                      <span class="_0cITKW_text" data-diff-code="">  bgBase: <span style="color:var(--shiki-token-string)">'#1b1b19'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_del" data-diff-line="del">
                      <span class="_0cITKW_number">114</span>
                      <span class="_0cITKW_text" data-diff-code="">  diffHeader: <span style="color:var(--shiki-token-string)">'#242422'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_del" data-diff-line="del">
                      <span class="_0cITKW_number">115</span>
                      <span class="_0cITKW_text" data-diff-code="">  diffBody: <span style="color:var(--shiki-token-string)">'#181816'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_context" data-diff-line="context">
                      <span class="_0cITKW_number">116</span>
                      <span class="_0cITKW_text" data-diff-code="">  inkPrimary: <span style="color:var(--shiki-token-string)">'#ff8414'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_context" data-diff-line="context">
                      <span class="_0cITKW_number">117</span>
                      <span class="_0cITKW_text" data-diff-code="">  inkRival: <span style="color:var(--shiki-token-string)">'#2b5eff'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_del" data-diff-line="del">
                      <span class="_0cITKW_number">118</span>
                      <span class="_0cITKW_text" data-diff-code="">  onBlue: <span style="color:var(--shiki-token-string)">'#121212'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_context" data-diff-line="context">
                      <span class="_0cITKW_number">119</span>
                      <span class="_0cITKW_text" data-diff-code="">} <span style="color:var(--shiki-token-keyword)">as const</span></span>
                    </div>
                  </section>
                </div>
                <div class="_0cITKW_column" data-diff-side="right">
                  <section class="_0cITKW_hunk">
                    <div class="_0cITKW_hunkHeader" data-diff-hunk-header="">@@ -112,11 +112,14 @@ export function buildS1Tokens</div>
                    <div class="_0cITKW_sideLine _0cITKW_context" data-diff-line="context">
                      <span class="_0cITKW_number">112</span>
                      <span class="_0cITKW_text" data-diff-code=""><span style="color:var(--shiki-token-keyword)">const</span> <span style="color:var(--shiki-token-constant)">SURFACE_DARK</span> = {</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_add" data-diff-line="add">
                      <span class="_0cITKW_number">113</span>
                      <span class="_0cITKW_text" data-diff-code="">  bgBase: <span style="color:var(--shiki-token-string)">'#151722'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_add" data-diff-line="add">
                      <span class="_0cITKW_number">114</span>
                      <span class="_0cITKW_text" data-diff-code="">  diffHeader: <span style="color:var(--shiki-token-string)">'#1d2133'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_add" data-diff-line="add">
                      <span class="_0cITKW_number">115</span>
                      <span class="_0cITKW_text" data-diff-code="">  diffBody: <span style="color:var(--shiki-token-string)">'#121520'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_context" data-diff-line="context">
                      <span class="_0cITKW_number">116</span>
                      <span class="_0cITKW_text" data-diff-code="">  inkPrimary: <span style="color:var(--shiki-token-string)">'#ff8414'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_context" data-diff-line="context">
                      <span class="_0cITKW_number">117</span>
                      <span class="_0cITKW_text" data-diff-code="">  inkRival: <span style="color:var(--shiki-token-string)">'#2b5eff'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_add" data-diff-line="add">
                      <span class="_0cITKW_number">118</span>
                      <span class="_0cITKW_text" data-diff-code="">  onBlue: <span style="color:var(--shiki-token-string)">'#fffbe7'</span>,</span>
                    </div>
                    <div class="_0cITKW_sideLine _0cITKW_context" data-diff-line="context">
                      <span class="_0cITKW_number">119</span>
                      <span class="_0cITKW_text" data-diff-code="">} <span style="color:var(--shiki-token-keyword)">as const</span></span>
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    `,
  })
}

function buildModelSettingsBlueDarkPage({ tokens }) {
  return buildHtmlDocument({
    title: 'S1 Model Search & Settings (blue dark)',
    side: 'blue',
    mode: 'dark',
    tokens,
    pluginCss: ['settings-general', 'model-selection'],
    extraCss: `
      html[data-dsh-splat-ui-skin] { --splat-corner-left-inset: -16px; --splat-corner-grain-inset: 0px; }
      .s1-settings-stage {
        height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px 28px;
        position: relative;
      }
      .s1-settings-wrap {
        position: relative;
        width: 1056px;
        height: 676px;
        display: flex;
        align-items: center;
        gap: 18px;
      }
      .AnXs9G_panel {
        width: 726px !important;
        height: 660px !important;
        max-height: 660px !important;
        flex: none;
      }
      ._1jfq5W_row,
      .CDP_Dq_row,
      .St8tea_setting,
      .jxYm2G_row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        padding: 14px 0;
        border-bottom: 0.5px solid var(--dsw-alias-border-l2);
      }
      ._1jfq5W_title,
      .CDP_Dq_title,
      .Iwzhua_title,
      .St8tea_settingTitle,
      .jxYm2G_title {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--dsw-alias-label-primary);
      }
      ._1jfq5W_desc,
      .St8tea_settingDescription,
      .jxYm2G_description {
        margin: 4px 0 0;
        font-size: 12px;
        line-height: 18px;
        color: var(--dsw-alias-label-tertiary);
      }
      ._1jfq5W_selector,
      .CDP_Dq_selector,
      .St8tea_button {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 34px;
        padding: 0 12px;
        border-radius: 8px;
        font-size: 13px;
        white-space: nowrap;
        flex: none;
      }
      .Iwzhua_group {
        padding: 14px 0;
        border-bottom: 0.5px solid var(--dsw-alias-border-l2);
      }
      .Iwzhua_cubeRow {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        margin-top: 10px;
      }
      .Iwzhua_themeCube {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        height: 44px;
        font-size: 13px;
        font-weight: 600;
      }
      .s1-model-float {
        position: relative;
        z-index: 30;
        width: 312px;
        flex: none;
        align-self: center;
        margin-top: -28px;
      }
      ._9r0rkG_menu {
        position: relative !important;
        width: 100% !important;
      }
    `,
    bodyHtml: `
      <main class="s1-settings-stage">
        <div class="s1-settings-wrap">
          <div tabindex="-1" data-shortcut-modal="settings" class="AnXs9G_panel" role="dialog" aria-modal="true" aria-labelledby="s1-settings-title">
            <div class="AnXs9G_navTitle" id="s1-settings-title" tabindex="-1"><div data-slot="settings.header" style="display:contents">设置</div></div>
            <nav class="AnXs9G_nav">
              <div class="AnXs9G_navList">
                <button type="button" class="AnXs9G_navCell AnXs9G_active" aria-current="true">
                  <span class="AnXs9G_navIcon" aria-hidden="true"><svg width="16" height="16" data-icon="dsw-icon-settings-outline-medium"><use href="#dsw-icon-settings-outline-medium"></use></svg></span>
                  <span class="AnXs9G_navLabel">通用设置</span>
                </button>
                <button type="button" class="AnXs9G_navCell">
                  <span class="AnXs9G_navIcon" aria-hidden="true"><svg width="16" height="16" data-icon="dsw-icon-data-outline-regular"><use href="#dsw-icon-data-outline-regular"></use></svg></span>
                  <span class="AnXs9G_navLabel">模型</span>
                </button>
                <button type="button" class="AnXs9G_navCell">
                  <span class="AnXs9G_navIcon" aria-hidden="true"><svg width="16" height="16" data-icon="dsw-icon-personalization-outline-medium"><use href="#dsw-icon-personalization-outline-medium"></use></svg></span>
                  <span class="AnXs9G_navLabel">内置插件</span>
                </button>
                <button type="button" class="AnXs9G_navCell">
                  <span class="AnXs9G_navIcon" aria-hidden="true"><svg width="16" height="16" data-icon="dsw-icon-agent-preset-outline-medium"><use href="#dsw-icon-agent-preset-outline-medium"></use></svg></span>
                  <span class="AnXs9G_navLabel">Agent 预设</span>
                </button>
              </div>
            </nav>
            <div class="AnXs9G_header">
              <div class="AnXs9G_actions">
                <div class="yHUiNq_action"><button type="button" class="_button_1ulci_2 _outline_1ulci_56 _sm_1ulci_28">打开配置文件</button></div>
              </div>
              <button type="button" class="AnXs9G_close" aria-label="关闭">
                <svg width="14" height="14" data-icon="dsw-icon-close-outline-regular"><use href="#dsw-icon-close-outline-regular"></use></svg>
              </button>
            </div>
            <div class="AnXs9G_options">
              <div class="RmVo8q_section">
                <div class="_1jfq5W_row">
                  <div class="_1jfq5W_rowText"><div class="_1jfq5W_title">权限</div><div class="_1jfq5W_desc">控制文件写入与终端执行的审批策略</div></div>
                  <span class="_root_1p5el_1"><button type="button" class="_1jfq5W_selector">工作区内修改<svg width="14" height="14" class="_1jfq5W_chevron" data-icon="dsw-icon-chevron-down-outline-regular"><use href="#dsw-icon-chevron-down-outline-regular"></use></svg></button></span>
                </div>
                <div class="CDP_Dq_row">
                  <div class="CDP_Dq_rowText"><div class="CDP_Dq_title">语言</div></div>
                  <span class="_root_1p5el_1"><button type="button" class="CDP_Dq_selector">中文<svg width="14" height="14" class="CDP_Dq_chevron" data-icon="dsw-icon-chevron-down-outline-regular"><use href="#dsw-icon-chevron-down-outline-regular"></use></svg></button></span>
                </div>
                <div class="Iwzhua_group">
                  <div class="Iwzhua_title">外观</div>
                  <div class="Iwzhua_cubeRow">
                    <button type="button" class="Iwzhua_themeCube" aria-pressed="false"><svg width="16" height="16" data-icon="dsw-icon-light-outline-medium"><use href="#dsw-icon-light-outline-medium"></use></svg>浅色</button>
                    <button type="button" class="Iwzhua_themeCube Iwzhua_selected" aria-pressed="true"><svg width="16" height="16" data-icon="dsw-icon-dark-outline-medium"><use href="#dsw-icon-dark-outline-medium"></use></svg>深色</button>
                    <button type="button" class="Iwzhua_themeCube" aria-pressed="false"><svg width="16" height="16" data-icon="dsw-icon-followsystem-outline-medium"><use href="#dsw-icon-followsystem-outline-medium"></use></svg>跟随系统</button>
                  </div>
                </div>
                <div class="uYSObG_row">
                  <div><div class="uYSObG_title">显示代码工作视图</div><div class="uYSObG_description">开启后，显示轨迹、本轮代码差异与 Agent 预设切换</div></div>
                  <button type="button" role="switch" aria-checked="true" aria-label="显示代码工作视图" class="_switch_1ik0f_5"><span class="_thumb_1ik0f_33"></span></button>
                </div>
                <div class="St8tea_setting">
                  <div class="St8tea_settingText"><div class="St8tea_settingTitle">快捷键</div><p class="St8tea_settingDescription">查看和编辑当前可用的快捷键和输入操作</p></div>
                  <button class="St8tea_button" type="button">编辑快捷键</button>
                </div>
                <div class="jxYm2G_row">
                  <div><div class="jxYm2G_title">启用深靛蓝夜战高对比阅读面</div><div class="jxYm2G_description">统一弹窗、代码岛与 Diff 标题栏为深靛蓝体系</div></div>
                  <button type="button" role="switch" aria-checked="true" aria-label="深靛蓝夜战高对比" class="_switch_1ik0f_5"><span class="_thumb_1ik0f_33"></span></button>
                </div>
                <div class="_0NG6bG_row">当前版本：SPLAT-STREET · 01</div>
              </div>
            </div>
          </div>

          <div class="s1-model-float">
            <div role="group" aria-label="模型与推理等级" data-menu-material="translucent" class="_9r0rkG_menu">
              <div class="_9r0rkG_searchRow">
                <span class="_9r0rkG_search"><input role="searchbox" placeholder="搜索模型…" aria-label="搜索模型" value="DeepSeek"></span>
              </div>
              <div role="menu" aria-label="模型" class="_9r0rkG_groups">
                <section role="group" data-menu-group="">
                  <div data-menu-group-heading="">尚兴广场 · 可用模型</div>
                  <button role="menuitemradio" aria-checked="true" class="_9r0rkG_option _9r0rkG_modelOption">
                    <span class="_9r0rkG_modelName">DeepSeek-V4.1-Flash</span>
                    <span class="_9r0rkG_check">✓</span>
                  </button>
                  <button role="menuitemradio" aria-checked="false" class="_9r0rkG_option _9r0rkG_modelOption">
                    <span class="_9r0rkG_modelName">DeepSeek-V4-Pro</span>
                  </button>
                  <button role="menuitemradio" aria-checked="false" class="_9r0rkG_option _9r0rkG_modelOption">
                    <span class="_9r0rkG_modelName">DeepSeek-V3.2-Reasoner</span>
                  </button>
                </section>
              </div>
            </div>
          </div>
        </div>
      </main>
    `,
  })
}

function buildMobileOrangePage({ mode = 'light', tokens, plazaDataUri }) {
  const isDark = mode === 'dark'
  const heroSvg = buildHeroSvgSplatoon1(plazaDataUri)
  return buildHtmlDocument({
    title: `S1 Mobile Viewport (orange ${mode})`,
    side: 'orange',
    mode,
    tokens,
    pluginCss: ['layout', 'conversation', 'chat', 'model-selection'],
    extraCss: `
      .s1-mobile-frame {
        height: 100vh;
        display: flex;
        flex-direction: column;
      }
      .s1-mobile-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 16px 6px;
        color: var(--dsw-alias-label-primary);
      }
      .s1-mobile-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border: 2px solid #141412;
        border-radius: 999px;
        background: #ff8414;
        color: #141412;
        font-size: 11px;
        font-weight: 900;
        letter-spacing: 0.04em;
        box-shadow: 2px 2px 0 #141412;
      }
      .s1-mobile-body {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 4px 14px 26px;
        gap: 10px;
      }
      .s1-mobile-thread {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 12px;
      }
      .s1-mobile-user {
        align-self: flex-end;
        max-width: 90%;
        padding: 10px 14px;
        border-radius: 16px;
        background: var(--dsw-specific-bubble);
        border: 2px solid ${isDark ? 'var(--splat-diff-dark-border, #313954)' : '#141412'};
        box-shadow: ${isDark ? '2px 3px 0 rgba(5, 7, 14, 0.72)' : '2px 3px 0 #141412'};
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
        font-weight: 600;
        line-height: 1.5;
      }
      .s1-mobile-assistant {
        font-size: 13px;
        line-height: 1.6;
        color: var(--dsw-alias-label-primary);
        padding: 0 2px;
      }
      .s1-mobile-code {
        border-radius: 12px;
        background: ${isDark ? '#121520' : '#0e111a'} !important;
        border: ${isDark ? '1.5px solid var(--splat-diff-dark-border, #313954)' : '2px solid #141412'};
        overflow: hidden;
        box-shadow: ${isDark ? '3px 4px 0 rgba(5, 7, 14, 0.65)' : '3px 4px 0 rgba(20, 20, 18, 0.28)'};
      }
      .s1-mobile-code-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 7px 12px;
        background: ${isDark ? '#1d2133' : '#1c1f27'} !important;
        ${isDark ? 'border-bottom: 1px solid var(--splat-diff-dark-divider, #262c44);' : ''}
        color: #f3f4fa !important;
        font-size: 11px;
        font-weight: 700;
      }
      .s1-mobile-code pre {
        margin: 0;
        padding: 11px 12px;
        background: ${isDark ? '#121520' : '#0e111a'} !important;
        font-family: var(--ds-font-family-code);
        font-size: 12px;
        line-height: 1.6;
        color: #f3f4fa !important;
        overflow: hidden;
      }
      .s1-mobile-composer {
        --dsh-composer-card-max-width: 100%;
        --dsh-composer-side-clearance: 0px;
      }
    `,
    bodyHtml: `
      <div class="mP3x-q_frame s1-mobile-frame" data-sidebar-drawer="" data-sidebar-collapsed="">
        <div class="s1-mobile-bar">
          <svg width="18" height="18" data-icon="dsw-icon-panel-left-outline-regular"><use href="#dsw-icon-panel-left-outline-regular"></use></svg>
          <span class="s1-mobile-badge">INKOPOLIS · 01</span>
          <svg width="18" height="18" data-icon="dsw-icon-new-chat-outline-medium"><use href="#dsw-icon-new-chat-outline-medium"></use></svg>
        </div>
        <div class="s1-mobile-body" data-phase="hero">
          <div class="WOwLGG_headline">
            <span class="WOwLGG_fishHitbox">
              <div data-slot="" style="display:contents">
                <span class="splat-ui-hero__brand">${heroSvg}</span>
              </div>
            </span>
            <span class="WOwLGG_titleGroup">
              <span>探索未至之境</span>
              <span class="WOwLGG_previewBadge">预览版</span>
            </span>
          </div>

          <div class="s1-mobile-thread">
            <div class="s1-mobile-user" data-message-bubble="">${isDark ? '切到斯普拉遁 1 祭典夜战，检查 390px 窄屏的泼墨与输入框边距。' : '切到斯普拉遁 1 橙方主场，检查 390px 窄屏的泼墨与输入框边距。'}</div>
            <div class="s1-mobile-assistant">窄屏自动收窄四周泼墨并保留完整 20px 紧致输入框与深靛代码岛：</div>
            <div class="s1-mobile-code">
              <div class="s1-mobile-code-head" data-code-block-banner="true">
                <span>splatoon1.ts</span>
                <span>390×844</span>
              </div>
              <div data-code-block-content="true">
                <pre><code><span style="color:#ff8a2b">export const</span> <span style="color:#ffe14d">EDITION</span> = <span style="color:#58b4ff">'splatoon1'</span>
<span style="color:#ff8a2b">export const</span> <span style="color:#ffe14d">SIDE</span> = <span style="color:#58b4ff">'orange'</span>
<span style="color:#858ca3">${isDark ? '// 夜战 #151722 · 橙蓝双阵营' : '// 暖纸 #F6F3E8 · 橙蓝双阵营'}</span></code></pre>
              </div>
            </div>
          </div>

          <div class="s1-mobile-composer">
            <div class="GRgSLq_root">
              ${buildComposerMarkup({ compact: true, placeholder: '输入 / 调用指令或 @ 引用文件…' })}
            </div>
          </div>
        </div>
      </div>
    `,
  })
}

function readPngSize(buffer) {
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  }
}

async function launchChrome(profileDir) {
  const chromePath = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  const child = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      `--user-data-dir=${profileDir}`,
      '--window-size=1440,1000',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true },
  )

  const port = await new Promise((resolvePort, rejectPort) => {
    let stderrText = ''
    const timer = setTimeout(() => rejectPort(new Error(`Chrome CDP startup timed out. stderr: ${stderrText}`)), 30000)
    child.stderr.on('data', (chunk) => {
      stderrText += chunk.toString('utf8')
      const match = stderrText.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//)
      if (match) {
        clearTimeout(timer)
        resolvePort(Number.parseInt(match[1], 10))
      }
    })
    child.on('exit', (code) => {
      clearTimeout(timer)
      rejectPort(new Error(`Chrome exited early (${code}). stderr: ${stderrText}`))
    })
  })

  let target
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
      target = list.find((item) => item.type === 'page')
      if (target) break
    } catch {}
    await new Promise((r) => setTimeout(r, 80))
  }
  if (!target) throw new Error('Could not find Chrome page target')

  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((res, rej) => {
    socket.onopen = res
    socket.onerror = rej
  })

  let nextId = 0
  const pending = new Map()
  const errors = []
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data)
    const entry = pending.get(message.id)
    if (entry) {
      clearTimeout(entry.timer)
      pending.delete(message.id)
      if (message.error) entry.rej(new Error(message.error.message))
      else entry.res(message.result)
    } else if (message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params)
    }
  }

  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++nextId
      const timer = setTimeout(() => {
        pending.delete(id)
        rej(new Error(`CDP ${method} timed out`))
      }, 60000)
      pending.set(id, { res, rej, timer })
      socket.send(JSON.stringify({ id, method, params }))
    })

  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) {
      throw new Error(`Evaluate failed: ${JSON.stringify(result.exceptionDetails)}`)
    }
    return result.result.value
  }

  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  })

  return { child, socket, send, evaluate, errors }
}

async function waitForPageSettled(evaluate) {
  await evaluate(`(async () => {
    if (document.readyState !== 'complete') {
      await new Promise((r) => window.addEventListener('load', r, { once: true }))
    }
    await document.fonts.ready
    const imgs = [...document.querySelectorAll('img')]
    await Promise.all(imgs.map((img) => (img.complete ? img.decode?.().catch(() => {}) : new Promise((r) => { img.onload = img.onerror = r }))))
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))
    return true
  })()`)
}

async function computeElementClip(evaluate, selector, padding, viewport) {
  const rect = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)})
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: r.x, y: r.y, width: r.width, height: r.height }
  })()`)
  if (!rect) throw new Error(`Clip selector not found: ${selector}`)
  const left = Math.max(0, Math.floor(rect.x - (padding.left ?? padding.all ?? 0)))
  const top = Math.max(0, Math.floor(rect.y - (padding.top ?? padding.all ?? 0)))
  const right = Math.min(viewport.width, Math.ceil(rect.x + rect.width + (padding.right ?? padding.all ?? 0)))
  const bottom = Math.min(viewport.height, Math.ceil(rect.y + rect.height + (padding.bottom ?? padding.all ?? 0)))
  return {
    x: left,
    y: top,
    width: Math.max(1, right - left),
    height: Math.max(1, bottom - top),
    scale: 1,
  }
}

async function main() {
  await mkdir(assetsOutDir, { recursive: true })

  const tokensModuleUrl = pathToFileURL(join(root, 'lib', 'tokens.js')).href
  const { buildEditionTokenOverrides } = await import(tokensModuleUrl)
  const orangeTokens = buildEditionTokenOverrides('splatoon1', { s1Side: 'orange' })
  const blueTokens = buildEditionTokenOverrides('splatoon1', { s1Side: 'blue' })

  const [skinCss, plazaPng] = await Promise.all([buildOwnedSkinCss(), readFile(join(root, 'src', 'client', 'assets', 'splatoon1', 'inkopolis-plaza.png'))])
  const plazaDataUri = `data:image/png;base64,${plazaPng.toString('base64')}`

  const virtualPages = new Map([
    ['workspace-orange-light', buildWorkspacePage({ side: 'orange', mode: 'light', tokens: orangeTokens, plazaDataUri })],
    ['workspace-orange-dark', buildWorkspacePage({ side: 'orange', mode: 'dark', tokens: orangeTokens, plazaDataUri })],
    ['workspace-blue-light', buildWorkspacePage({ side: 'blue', mode: 'light', tokens: blueTokens, plazaDataUri })],
    ['workspace-blue-dark', buildWorkspacePage({ side: 'blue', mode: 'dark', tokens: blueTokens, plazaDataUri })],
    ['input-menu-blue-light', buildInputMenuBlueLightPage({ tokens: blueTokens })],
    ['appearance-s1-orange', buildAppearancePanelPage({ side: 'orange', tokens: orangeTokens })],
    ['appearance-s1-blue', buildAppearancePanelPage({ side: 'blue', tokens: blueTokens })],
    ['diff-dark', buildDiffDarkPage({ tokens: orangeTokens })],
    ['model-settings-blue-dark', buildModelSettingsBlueDarkPage({ tokens: blueTokens })],
    ['mobile-orange-light', buildMobileOrangePage({ mode: 'light', tokens: orangeTokens, plazaDataUri })],
    ['mobile-orange-dark', buildMobileOrangePage({ mode: 'dark', tokens: orangeTokens, plazaDataUri })],
  ])

  const server = createServer(async (req, res) => {
    try {
      const urlPath = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
      if (urlPath === '/__s1_skin__.css') {
        res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' })
        res.end(skinCss)
        return
      }
      if (urlPath.startsWith('/__s1_fixture__/')) {
        const key = urlPath.slice('/__s1_fixture__/'.length).replace(/\.html$/, '')
        const html = virtualPages.get(key)
        if (!html) {
          res.writeHead(404)
          res.end('Not found')
          return
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(html)
        return
      }
      if (urlPath.startsWith('/__css__/')) {
        const rel = urlPath.slice('/__css__/'.length)
        const filePath = resolve(showcaseCssDir, rel)
        if (!filePath.startsWith(showcaseCssDir)) {
          res.writeHead(403)
          res.end('Forbidden')
          return
        }
        const data = await readFile(filePath)
        res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(filePath)] ?? 'application/octet-stream' })
        res.end(data)
        return
      }
      const staticPath = resolve(root, `.${urlPath}`)
      if (!staticPath.startsWith(root)) {
        res.writeHead(403)
        res.end('Forbidden')
        return
      }
      const data = await readFile(staticPath)
      res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(staticPath)] ?? 'application/octet-stream' })
      res.end(data)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  })

  await new Promise((res) => server.listen(0, '127.0.0.1', res))
  const { port: serverPort } = server.address()
  const baseUrl = `http://127.0.0.1:${serverPort}`

  const profileDir = join(root, '.tmp', `promo-s1-assets-chrome-${Date.now()}`)
  await mkdir(profileDir, { recursive: true })

  const jobs = [
    {
      name: 's1-workspace-orange-light',
      page: 'workspace-orange-light',
      viewport: { width: 1440, height: 1000, mobile: false },
    },
    {
      name: 's1-hero-orange-light',
      page: 'workspace-orange-light',
      viewport: { width: 1440, height: 1000, mobile: false },
      clipSelector: '#s1-hero-target',
      clipPadding: { left: 26, right: 44, top: 18, bottom: 14 },
    },
    {
      name: 's1-hero-orange-dark',
      page: 'workspace-orange-dark',
      viewport: { width: 1440, height: 1000, mobile: false },
      clipSelector: '#s1-hero-target',
      clipPadding: { left: 26, right: 44, top: 18, bottom: 14 },
    },
    {
      name: 's1-workspace-blue-light',
      page: 'workspace-blue-light',
      viewport: { width: 1440, height: 1000, mobile: false },
    },
    {
      name: 's1-composer-blue-light',
      page: 'workspace-blue-light',
      viewport: { width: 1440, height: 1000, mobile: false },
      clipSelector: '[data-composer-card="true"]',
      clipPadding: { left: 16, right: 18, top: 6, bottom: 20 },
    },
    {
      name: 's1-workspace-blue-dark',
      page: 'workspace-blue-dark',
      viewport: { width: 1440, height: 1000, mobile: false },
    },
    {
      name: 's1-input-menu-blue-light',
      page: 'input-menu-blue-light',
      viewport: { width: 680, height: 680, mobile: false },
    },
    {
      name: 's1-appearance-s1-orange',
      page: 'appearance-s1-orange',
      viewport: { width: 740, height: 830, mobile: false },
    },
    {
      name: 's1-appearance-s1-blue',
      page: 'appearance-s1-blue',
      viewport: { width: 740, height: 830, mobile: false },
    },
    {
      name: 's1-diff-dark',
      page: 'diff-dark',
      viewport: { width: 880, height: 500, mobile: false },
    },
    {
      name: 's1-model-settings-blue-dark',
      page: 'model-settings-blue-dark',
      viewport: { width: 1120, height: 740, mobile: false },
    },
    {
      name: 's1-mobile-orange-light',
      page: 'mobile-orange-light',
      viewport: { width: 390, height: 844, mobile: true },
    },
    {
      name: 's1-mobile-orange-dark',
      page: 'mobile-orange-dark',
      viewport: { width: 390, height: 844, mobile: true },
    },
  ]

  let chrome
  try {
    chrome = await launchChrome(profileDir)
    let loadedKey = null

    for (const job of jobs) {
      const pageKey = `${job.page}:${job.viewport.width}x${job.viewport.height}:${job.viewport.mobile}`
      if (loadedKey !== pageKey) {
        await chrome.send('Emulation.setDeviceMetricsOverride', {
          width: job.viewport.width,
          height: job.viewport.height,
          deviceScaleFactor: 2,
          mobile: job.viewport.mobile,
        })
        await chrome.send('Page.navigate', { url: `${baseUrl}/__s1_fixture__/${job.page}.html` })
        await waitForPageSettled(chrome.evaluate)
        loadedKey = pageKey
      }

      const clip = job.clipSelector ? await computeElementClip(chrome.evaluate, job.clipSelector, job.clipPadding, job.viewport) : undefined
      const shot = await chrome.send('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
        ...(clip ? { clip } : { captureBeyondViewport: false }),
      })

      const pngBuffer = Buffer.from(shot.data, 'base64')
      const outPath = join(assetsOutDir, `${job.name}.png`)
      await writeFile(outPath, pngBuffer)
      const { width, height } = readPngSize(pngBuffer)
      console.log(`[s1-assets] ${job.name}.png -> ${width}x${height} (${(pngBuffer.length / 1024).toFixed(1)} KB)`)
    }

    if (chrome.errors.length > 0) {
      throw new Error(`Browser runtime exceptions: ${JSON.stringify(chrome.errors)}`)
    }
  } finally {
    if (chrome?.socket?.readyState === 1) {
      try {
        await chrome.send('Browser.close')
      } catch {}
      chrome.socket.close()
    }
    if (chrome?.child && chrome.child.exitCode === null) {
      chrome.child.kill()
    }
    server.close()
    await rm(profileDir, { recursive: true, force: true }).catch(() => {})
  }
}

await main()
