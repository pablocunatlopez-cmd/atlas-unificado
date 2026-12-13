import type {Brief,StudioMode} from './scene';
import type {ErasTeamReport} from './eras-job';
export type StudioProject={id:string;title:string;mode:StudioMode;prompt:string;brief:Brief;code:string;teamReport?:ErasTeamReport;revision:number;viewingVersion:number;createdAt:string;updatedAt:string;versions:{version:number;date:string}[]};
export type ProjectSummary=Pick<StudioProject,'id'|'title'|'mode'|'revision'|'updatedAt'>;
