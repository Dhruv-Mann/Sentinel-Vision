export default function DashboardLoading() {
  return (
    <main className="frame py-6" role="status">
      <span className="sr-only">Loading</span>
      <div className="placeholder h-10 w-52" />
      <div className="placeholder mt-8 h-28" />
      <div className="placeholder mt-8 h-72" />
    </main>
  );
}
