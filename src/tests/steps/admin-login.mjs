import { Given, When, Then } from '@cucumber/cucumber';
import { randomUUID, createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { localUrl } from '../../database/run.mjs';
Given('I sign in with the local development administrator account', async function(){
 const url=new URL(await localUrl());
 const tag=createHash('sha256').update(url.host+url.pathname).digest('hex').slice(0,12);
 const credentials=process.env.PIO_BDD_PASSWORD?{phone:'+12025550199',password:process.env.PIO_BDD_PASSWORD}:JSON.parse(await readFile(new URL('../../../.local/admin-'+tag+'.json',import.meta.url),'utf8'));
 const origin=new URL(process.env.PIO_WEB_URL??'http://127.0.0.1:3000');
 if(!['127.0.0.1','localhost'].includes(origin.hostname))throw Error('Local development test only');
 await this.page.goto('/login');await this.page.getByLabel('Phone number').fill(credentials.phone);await this.page.getByLabel('Password',{exact:true}).fill(credentials.password);
 await this.page.getByRole('button',{name:'Sign in'}).click();await this.page.getByRole('heading',{name:'Admin home'}).waitFor();
});
When('I create a community from the Community tab', async function(){
 await this.page.getByRole('button',{name:'Community',exact:true}).click();
 this.communityName='Test neighbourhood '+randomUUID().slice(0,8);
 await this.page.getByText('Add community',{exact:true}).click();await this.page.getByLabel('Community name').fill(this.communityName);
 await this.page.getByLabel('Community slug').fill(this.communityName.toLowerCase().replaceAll(' ','-'));
 await this.page.getByRole('button',{name:'Create community'}).click();
});
Then('the new community can issue a resident invitation',async function(){
 await this.page.getByRole('heading',{name:this.communityName}).waitFor();
 await this.page.getByRole('button',{name:'Invite resident'}).click();await this.page.getByRole('link',{name:'Open resident invitation'}).waitFor();
});
