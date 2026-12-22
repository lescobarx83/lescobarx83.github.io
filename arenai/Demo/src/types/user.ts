export interface UserData {
    id?: number;
    id_user?: number;
    name: string;
    lastName?: string | null;
    email: string;
    username: string;
    role?: string;
    userRole?: string;
    avatar?: string;
    profilePicture?: string;
    profile_picture_name?: string;
    first_login?: boolean;
    institution?: {
        id: number;
        name: string;
    } | null;
}

export interface AppPage {
    url: string;
    iosIcon: string;
    mdIcon: string;
    titleKey: string;
}
