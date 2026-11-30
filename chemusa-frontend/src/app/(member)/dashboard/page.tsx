export default function MemberDashboard() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Member Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white rounded-lg shadow">
          <h3 className="text-gray-500 text-sm">Current Balance (Read-Only)</h3>
          <p className="text-2xl font-bold text-primary mt-2">$0.00</p>
        </div>
        <div className="p-6 bg-white rounded-lg shadow">
          <h3 className="text-gray-500 text-sm">Upcoming Events</h3>
          <p className="text-2xl font-bold text-primary mt-2">0</p>
        </div>
        <div className="p-6 bg-white rounded-lg shadow">
          <h3 className="text-gray-500 text-sm">New Announcements</h3>
          <p className="text-2xl font-bold text-primary mt-2">0</p>
        </div>
      </div>
    </div>
  );
}
