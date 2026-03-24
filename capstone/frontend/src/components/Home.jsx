export default function Home({ user }) {
  return (
    <div>
      <h1>Welcome {user?.username} 🎉</h1>
    </div>
  );
}