/** For display only. Countries are always compared by code. */
const names = new Intl.DisplayNames(['en'], { type: 'region' })
export const countryName = (iso: string) => names.of(iso) ?? iso
