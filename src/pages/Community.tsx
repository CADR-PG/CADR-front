import { useState } from 'react';
import { Tab, Tabs } from '@mui/material';
import NavBar from '../components/NavBar';
import SnackbarProvider from '../components/SnackbarProvider';
import useAuth from '../hooks/useAuth';
import useUserStore from '../stores/useUserStore';
import useCommunityEvents from '../hooks/community/useCommunityEvents';
import ChatList from '../components/community/ChatList';
import ChatWindow from '../components/community/ChatWindow';
import CreateGroupDialog from '../components/community/CreateGroupDialog';
import FriendsPanel from '../components/community/FriendsPanel';
import RequestsPanel from '../components/community/RequestsPanel';
import BlockedPanel from '../components/community/BlockedPanel';
import ProfileSettings from '../components/community/ProfileSettings';
import type { ChatId } from '../types/Community';

type Section = 'chats' | 'friends' | 'requests' | 'blocked' | 'profile';

function Community() {
  useAuth();
  const { isLoggedIn } = useUserStore();
  useCommunityEvents(isLoggedIn);
  const [section, setSection] = useState<Section>('chats');
  const [chatId, setChatId] = useState<ChatId | null>(null);
  const [creating, setCreating] = useState(false);

  const openChat = (id: ChatId) => {
    setChatId(id);
    setSection('chats');
  };

  return (
    <div className="container">
      <NavBar />
      <div className="community">
        <Tabs
          value={section}
          onChange={(_, value: Section) => setSection(value)}
          variant="scrollable"
        >
          <Tab value="chats" label="Chats" />
          <Tab value="friends" label="Friends" />
          <Tab value="requests" label="Requests" />
          <Tab value="blocked" label="Blocked" />
          <Tab value="profile" label="Profile" />
        </Tabs>
        {isLoggedIn && section === 'chats' && (
          <div className="community-chats">
            <ChatList
              selectedId={chatId}
              onSelect={setChatId}
              onCreateGroup={() => setCreating(true)}
            />
            {chatId ? (
              <ChatWindow key={chatId} chatId={chatId} />
            ) : (
              <div className="community-chatwindow community-empty">
                Select a chat
              </div>
            )}
          </div>
        )}
        {isLoggedIn && section === 'friends' && (
          <FriendsPanel onOpenChat={openChat} />
        )}
        {isLoggedIn && section === 'requests' && <RequestsPanel />}
        {isLoggedIn && section === 'blocked' && <BlockedPanel />}
        {isLoggedIn && section === 'profile' && <ProfileSettings />}
      </div>
      <CreateGroupDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={openChat}
      />
      <SnackbarProvider />
    </div>
  );
}

export default Community;
