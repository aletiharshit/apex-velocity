import {standard,type Signal,type Rules} from '../vehicle-physics/control.ts'
export const version='av-race-10'
export const paints=['#c50725','#1766df','#ec930a','#008d7b','#bcbec5','#712ccb']
export type Options={rules:Rules,title:string,id:string,laps:number,weather:number,hour:number,capacity:number,lock:string,public:boolean,bots:number,pace:number}
export const defaults:Options={rules:standard,title:'Race night',id:'ridge',laps:5,weather:0,hour:0,capacity:6,lock:'Free',public:false,bots:0,pace:0.7}
export type Player={id:string,name:string,auto:boolean,color:number,ready:boolean,online:boolean,latency:number,bot:boolean}
export type Lobby={code:string,config:Options,host:string,phase:string,players:Player[],messages:string[],asset:string}
export type State={ghost:number,capturing:boolean,choosing:boolean,slot:number,lane:number,service:number,compound:number,penalty:number,stops:number,retired:boolean,failure:string,removed:boolean,id:string,x:number,z:number,heading:number,gear:number,rpm:number,speed:number,spin:number,steer:number,time:number,best:number,lap:number,index:number,gate:number,hits:number,limiter:boolean,splits:number[],finish:number,rank:number,started:boolean,cut:number,lock:number}
export type Snapshot={control:Signal,phase:string,lights:number,elapsed:number,cars:State[]}
