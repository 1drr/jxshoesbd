import Link from "next/link";

export const metadata = { title: "Page Not Found" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 text-center">
      <p className="text-7xl font-black text-red-700">404</p>
      <h1 className="mt-4 text-2xl font-extrabold text-neutral-900">Page Not Found</h1>
      <p className="mt-2 text-sm text-neutral-500">
        The page you're looking for doesn't exist — maybe the shoe walked away.
      </p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-red-700 px-6 py-3 text-sm font-bold text-white hover:bg-red-800">
        Back to Home
      </Link>
    </div>
  );
}
