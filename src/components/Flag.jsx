export default function Flag({ country, size = 40 }) {
  return (
    <img
      className="flag"
      src={`https://flagcdn.com/w80/${country.cca2.toLowerCase()}.png`}
      alt=""
      width={size}
    />
  );
}
