// Generates a simple inline SVG "screenshot" stand-in for fake/demo flights.
// Real uploads use the actual image data URL instead — see UploadForm.
export function placeholderScreenshot(
  departureAirport: string,
  arrivalAirport: string,
  cost: number,
): string {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="480" height="300">
      <rect width="480" height="300" fill="#f4f4f5"/>
      <rect x="0" y="0" width="480" height="56" fill="#18181b"/>
      <text x="24" y="35" font-family="Arial, sans-serif" font-size="20" fill="#ffffff">Google Flights (demo)</text>
      <text x="24" y="130" font-family="Arial, sans-serif" font-size="34" fill="#18181b" font-weight="bold">${departureAirport} &#8594; ${arrivalAirport}</text>
      <text x="24" y="175" font-family="Arial, sans-serif" font-size="18" fill="#52525b">One-way</text>
      <text x="24" y="230" font-family="Arial, sans-serif" font-size="28" fill="#16a34a" font-weight="bold">$${cost.toFixed(2)}</text>
      <text x="24" y="270" font-family="Arial, sans-serif" font-size="14" fill="#a1a1aa">Placeholder image — replace with a real screenshot</text>
    </svg>
  `.trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
