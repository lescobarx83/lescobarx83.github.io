import { UserData } from '../types/user';

export const getUserData = (): UserData => {
  try {
    const storedData = localStorage.getItem('userData');
    if (storedData) {
      const parsed = JSON.parse(storedData);
      return {
        ...parsed,
        id: parsed.id ?? parsed.id_user,
        id_user: parsed.id_user ?? parsed.id,
      };
    }
  } catch (error) {
    console.error('Error parsing user data:', error);
  }

  return {
    id: 999,
    id_user: 999,
    name: 'Guest Student',
    email: 'student@arenai.local',
    username: 'guest',
  };
};

export const saveUserData = (data: UserData): void => {
  try {
    localStorage.setItem('userData', JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('arenai-auth-change'));
  } catch (error) {
    console.error('Error saving user data:', error);
  }
};
