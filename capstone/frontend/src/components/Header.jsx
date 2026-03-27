export default function Header({ user, onLogout }) {
    return (
        <div style={styles.header}>
            <h3 style={styles.title}>Welcome {user?.username} 👋</h3>

            <button onClick={onLogout} style={styles.logout}>
                Logout
            </button>
        </div>
    );
}

const styles = {
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "10px 20px",
        backgroundColor: "#f5f5f5",
        borderBottom: "1px solid #ccc",
    },
    title: {
        margin: 0,
    },
    logout: {
        cursor: "pointer",
    },
};