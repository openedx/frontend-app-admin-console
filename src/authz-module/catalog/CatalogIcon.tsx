import type { ComponentProps } from 'react';
import { Icon } from '@openedx/paragon';
import {
  AccessTime, Accessibility, AccountCircle, Add, AddCircle, AddCircleOutline,
  AdminPanelSettings, Alarm, Announcement, Archive, ArrowBack, ArrowDownward, ArrowDropDown,
  ArrowDropUp, ArrowForward, ArrowUpward, Article, Assessment, Assignment, AttachFile, Attachment,
  AutoAwesomeMosaic, AutoStories, Award, BarChart, Block, Bolt, Book, BookOpen, Bookmark,
  BookmarkBorder, Calendar, Cancel, Check, CheckCircle, CheckCircleOutline, Checklist, ChevronLeft,
  ChevronRight, Close, Code, CollectionsBookmark, Comment, ContentCopy, Dashboard, Delete,
  DeleteOutline, Description, Download, DownloadDone, DragIndicator, DrawShapes, Edit, EditOutline,
  Email, Error, ErrorOutline, Event, ExpandLess, ExpandMore, Extension, FilterList, FirstPage,
  Folder, FolderOpen, Forum, Fullscreen, FullscreenExit, Grading, GridView, Group, Groups, Help,
  HelpOutline, Home, HourglassEmpty, ImageIcon, Info, InfoOutline, InsertDriveFile, Insights,
  Institution, Key, Language, LastPage, LibraryBooks, Lightbulb, Link, List, LmsBook,
  LmsCompletionSolid, LmsEditSquare, LmsVideocam, Lock, LockOpen, Login, Logout, ManageAccounts,
  MenuIcon, MoreHoriz, MoreVert, Notes, Notifications, NotificationsOff, OpenInNew, Pause, Pending,
  People, Person, PersonAdd, PersonRemove, PictureAsPdf, Place, PlayArrow, PlayCircle, Print,
  Program, Public, Publish, QuestionAnswer, Quiz, Redo, Refresh, Remove, RemoveCircleOutline,
  Save, Schedule, School, Search, Security, Send, Settings, Share, Sort, SpinnerIcon,
  Star, StarBorder, SupervisorAccount, Sync, Tag, TextSnippet, Translate, TrendingUp, Tune, Undo,
  UnfoldMore, Upload, UploadFile, Verified, VerifiedUser, Videocam, ViewList, Visibility,
  VisibilityOff, Warning, WorkspacePremium,
} from '@openedx/paragon/icons';

type ParagonIconProps = ComponentProps<typeof Icon>;
type IconProps = Omit<ParagonIconProps, 'src'>;

interface CatalogIconProps extends IconProps {
  // AuthZ icon identifier from the role catalog API (e.g. `institution`).
  name: string | null;
}

// Keep these identifiers in sync with AUTHZ_ICONS in the openedx-authz icon reference.
const catalogIcons = new Map<string, ParagonIconProps['src']>([
  // Roles and permissions
  ['institution', Institution],
  ['person', Person],
  ['place', Place],
  ['add', Add],
  ['school', School],
  ['language', Language],
  ['library_books', LibraryBooks],
  ['collections_bookmark', CollectionsBookmark],
  ['visibility', Visibility],
  ['book_open', BookOpen],
  ['edit_outline', EditOutline],
  ['edit', Edit],
  ['download_done', DownloadDone],
  ['checklist', Checklist],
  ['spinner', SpinnerIcon],
  ['settings', Settings],
  ['description', Description],
  ['folder', Folder],
  ['delete', Delete],
  ['calendar', Calendar],
  ['event', Event],
  ['award', Award],
  ['people', People],
  ['group', Group],
  ['tag', Tag],
  ['verified', Verified],
  ['download', Download],
  ['arrow_downward', ArrowDownward],
  ['arrow_upward', ArrowUpward],
  ['draw_shapes', DrawShapes],
  ['program', Program],
  ['text_snippet', TextSnippet],
  ['auto_awesome_mosaic', AutoAwesomeMosaic],

  // Navigation
  ['arrow_back', ArrowBack],
  ['arrow_forward', ArrowForward],
  ['chevron_left', ChevronLeft],
  ['chevron_right', ChevronRight],
  ['expand_more', ExpandMore],
  ['expand_less', ExpandLess],
  ['arrow_drop_down', ArrowDropDown],
  ['home', Home],
  ['menu', MenuIcon],
  ['more_vert', MoreVert],
  ['more_horiz', MoreHoriz],
  ['open_in_new', OpenInNew],
  ['close', Close],
  ['drag_indicator', DragIndicator],
  ['logout', Logout],
  ['arrow_drop_up', ArrowDropUp],
  ['unfold_more', UnfoldMore],
  ['first_page', FirstPage],
  ['last_page', LastPage],
  ['fullscreen', Fullscreen],
  ['fullscreen_exit', FullscreenExit],
  ['login', Login],

  // Actions
  ['add_circle_outline', AddCircleOutline],
  ['remove', Remove],
  ['delete_outline', DeleteOutline],
  ['content_copy', ContentCopy],
  ['save', Save],
  ['search', Search],
  ['check', Check],
  ['refresh', Refresh],
  ['link', Link],
  ['upload', Upload],
  ['filter_list', FilterList],
  ['sort', Sort],
  ['publish', Publish],
  ['visibility_off', VisibilityOff],
  ['add_circle', AddCircle],
  ['remove_circle_outline', RemoveCircleOutline],
  ['undo', Undo],
  ['redo', Redo],
  ['share', Share],
  ['tune', Tune],
  ['print', Print],
  ['send', Send],
  ['archive', Archive],
  ['block', Block],

  // Status & feedback
  ['info', Info],
  ['info_outline', InfoOutline],
  ['warning', Warning],
  ['error', Error],
  ['error_outline', ErrorOutline],
  ['check_circle', CheckCircle],
  ['cancel', Cancel],
  ['help_outline', HelpOutline],
  ['access_time', AccessTime],
  ['check_circle_outline', CheckCircleOutline],
  ['help', Help],
  ['pending', Pending],
  ['hourglass_empty', HourglassEmpty],
  ['sync', Sync],
  ['schedule', Schedule],
  ['alarm', Alarm],

  // Users & access
  ['account_circle', AccountCircle],
  ['person_add', PersonAdd],
  ['person_remove', PersonRemove],
  ['groups', Groups],
  ['manage_accounts', ManageAccounts],
  ['admin_panel_settings', AdminPanelSettings],
  ['lock', Lock],
  ['lock_open', LockOpen],
  ['email', Email],
  ['supervisor_account', SupervisorAccount],
  ['security', Security],
  ['verified_user', VerifiedUser],
  ['key', Key],

  // Learning & content
  ['assignment', Assignment],
  ['quiz', Quiz],
  ['grading', Grading],
  ['assessment', Assessment],
  ['article', Article],
  ['videocam', Videocam],
  ['play_circle', PlayCircle],
  ['forum', Forum],
  ['extension', Extension],
  ['workspace_premium', WorkspacePremium],
  ['lms_book', LmsBook],
  ['lms_videocam', LmsVideocam],
  ['lms_edit_square', LmsEditSquare],
  ['lms_completion_solid', LmsCompletionSolid],
  ['auto_stories', AutoStories],
  ['book', Book],
  ['play_arrow', PlayArrow],
  ['pause', Pause],
  ['question_answer', QuestionAnswer],
  ['comment', Comment],
  ['notes', Notes],
  ['code', Code],
  ['translate', Translate],
  ['accessibility', Accessibility],

  // Files & data
  ['insert_drive_file', InsertDriveFile],
  ['upload_file', UploadFile],
  ['attach_file', AttachFile],
  ['image', ImageIcon],
  ['bar_chart', BarChart],
  ['folder_open', FolderOpen],
  ['attachment', Attachment],
  ['picture_as_pdf', PictureAsPdf],
  ['trending_up', TrendingUp],
  ['insights', Insights],

  // Views & layout
  ['dashboard', Dashboard],
  ['grid_view', GridView],
  ['view_list', ViewList],
  ['list', List],

  // Communication
  ['notifications', Notifications],
  ['notifications_off', NotificationsOff],
  ['announcement', Announcement],

  // General
  ['star', Star],
  ['star_border', StarBorder],
  ['bookmark', Bookmark],
  ['bookmark_border', BookmarkBorder],
  ['public', Public],
  ['bolt', Bolt],
  ['lightbulb', Lightbulb],
]);

const NoIcon = () => null;

/**
 * Renders the mapped icon. For an unknown identifier it renders an empty icon of the same size, so
 * the layout doesn't shift. When the catalog sends no icon, it renders nothing.
 */
const CatalogIcon = ({ name, ...iconProps }: CatalogIconProps) => {
  if (name === null) return null;

  return <Icon src={catalogIcons.get(name) ?? NoIcon} {...iconProps} />;
};

export default CatalogIcon;
