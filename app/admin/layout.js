import AdminManifest from '@/components/AdminManifest';

export default function AdminLayout({ children }) {
  return (
    <>
      <AdminManifest />
      {children}
    </>
  );
}
