const queues = [
  "Listing moderation",
  "Membership applications",
  "Product inspections",
  "Service activation",
];
export default function Admin() {
  return (
    <>
      <p className="overline">Community administration · Demo</p>
      <h1>Review queue</h1>
      <p>Garden Heights</p>
      <table>
        <thead>
          <tr>
            <th>Work queue</th>
            <th>Review status</th>
          </tr>
        </thead>
        <tbody>
          {queues.map((q) => (
            <tr key={q}>
              <th>{q}</th>
              <td>No sample requests</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
