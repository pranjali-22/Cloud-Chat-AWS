const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@300;400&family=Cormorant+Garamond:ital,wght@0,300;1,300&display=swap');

  .header-root {
    position: sticky;
    top: 0;
    z-index: 100;
    background: rgba(10,10,10,0.85);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border-bottom: 1px solid rgba(212,175,55,0.12);
    font-family: 'Geist Mono', monospace;
  }

  .header-inner {
    max-width: 860px;
    margin: 0 auto;
    padding: 0 32px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .header-brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .header-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(212,175,55,0.8);
    box-shadow: 0 0 8px rgba(212,175,55,0.4);
  }

  .header-wordmark {
    font-size: 10px;
    letter-spacing: 0.3em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.5);
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 20px;
  }

  .header-user {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .header-avatar {
    width: 28px;
    height: 28px;
    border: 1px solid rgba(212,175,55,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    color: rgba(212,175,55,0.8);
    letter-spacing: 0.05em;
    background: rgba(212,175,55,0.06);
    flex-shrink: 0;
  }

  .header-username {
    font-size: 11px;
    letter-spacing: 0.1em;
    color: rgba(240,235,224,0.45);
  }

  .header-sep {
    width: 1px;
    height: 18px;
    background: rgba(240,235,224,0.08);
  }

  .logout-btn {
    background: none;
    border: 1px solid rgba(240,235,224,0.1);
    padding: 6px 16px;
    font-family: 'Geist Mono', monospace;
    font-size: 10px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(240,235,224,0.3);
    cursor: pointer;
    transition: border-color 0.2s, color 0.2s;
  }

  .logout-btn:hover {
    border-color: rgba(212,175,55,0.35);
    color: rgba(212,175,55,0.7);
  }
`;

function getInitials(user) {
    if (user?.display_name) {
        return user.display_name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
    }
    return (user?.username || "?")[0].toUpperCase();
}

export default function Header({ user, onLogout }) {
    return (
        <>
            <style>{styles}</style>
            <header className="header-root">
                <div className="header-inner">
                    <div className="header-brand">
                        <div className="header-dot" />
                        <span className="header-wordmark">Messages</span>
                    </div>

                    <div className="header-right">
                        <div className="header-user">
                            <div className="header-avatar">{getInitials(user)}</div>
                            <span className="header-username">
                {user?.display_name || user?.username}
              </span>
                        </div>

                        <div className="header-sep" />

                        <button className="logout-btn" onClick={onLogout}>
                            Sign out
                        </button>
                    </div>
                </div>
            </header>
        </>
    );
}