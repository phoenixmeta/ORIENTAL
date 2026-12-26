/* Material and exhibit adapters for the signed R07A and Classic Final scenes. */
const r08Materials = {
  "foyer": "#version 300 es\nprecision highp float;\nprecision highp sampler2DShadow;\nin vec3 p,n;\nuniform sampler2DShadow shade;\nuniform vec3 eye,base;\nuniform bool flower;\nuniform float opacity,metal,rough,texel;\nuniform int mode;\nout vec4 color;\nfloat hash(vec2 v){vec3 a=fract(v.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}\nfloat noise(vec2 v){vec2 i=floor(v),t=fract(v);t=t*t*(3.-2.*t);return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);}\nfloat sunlight(){\n vec2 uv=vec2((p.z-p.x*.48+1.8)/21.,(p.y+p.x*.59-1.6)/9.)+.5;\n float strength=0.;\n for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)\n strength+=texture(shade,vec3(uv+vec2(i,j)*texel*3.8,.5+p.x/16.-.0018));\n return strength/9.;\n}\nfloat line(float x){return 1.-smoothstep(.0,.003+fwidth(x),abs(fract(x+.5)-.5));}\nuniform sampler2D lightAtlas;\nuniform float fiber;\nfloat bell(float v){return exp(-v*v);}\nfloat stripes(float u){\n float wav=.032*noise(vec2(u*4.,2.));\n float v=fract(u*.75+wav);\n return .17+.83*smoothstep(.045,.115,abs(v-.5))*(.39+.61*smoothstep(.11,.27,v));\n}\nvec3 stone(vec3 view){\n vec2 U=p.xz/vec2(9.,18.)+.5;\n float lod=log2(float(textureSize(lightAtlas,0).x)/1536.);\n vec3 fine=textureLod(lightAtlas,U,lod+1.48).rgb;\n vec3 mid=textureLod(lightAtlas,U,lod+2.89).rgb;\n vec3 wide=textureLod(lightAtlas,U,lod+4.16).rgb;\n vec3 far=textureLod(lightAtlas,U,lod+5.7).rgb;\n float bx=abs(p.x);\n float patina=noise(p.xz*1.35)+.4*noise(p.xz*8.)+.21*noise(p.xz*45.)+.18*noise(p.xz*230.);\n float grout=max(line(p.x*.73),line((p.z+.96)*.73));\n vec3 albedo=vec3(.518,.473,.406)*(.87+.157*patina-.098*grout);\n float dx=p.x+4.3;\n float w=p.z-.39*dx;\n float cut=noise(vec2(dx*.65,w*5.))*.39+noise(vec2(dx*1.13,w*9.))*.35+.26*noise(vec2(dx*1.87,w*20.1));\n float shaft=(.28+.72*stripes(w))*(.08+.92*smoothstep(.29,.65,cut));\n float s=.21*fine.r+.46*mid.r+.28*wide.r+.05*far.r;\n float direct=(1.-s)*(.08+.92*shaft)*(1.-smoothstep(5.64,6.8,dx));\n float ambient=.45+.085*cos(p.z*2.32)+.08*noise(p.xz*.94)+.085*bell((p.x+3.8)*.95);\n float contact=(1.-.40*fine.b-.29*wide.b-.31*far.b);\n contact*=1.-.37*exp(-abs(bx-.963)*9.-abs(p.z)*16.);\n contact*=1.-.42*exp(-abs(p.z)*7.2)*smoothstep(1.,1.62,bx);\n contact*=1.-.30*exp(-abs(bx-4.22)*7.)-.19*exp(-abs(p.z-5.3)*6.);\n contact*=1.-.37*exp(-abs(p.z+2.08)*8.)*smoothstep(1.33,1.75,bx)*smoothstep(-3.68,-3.,-bx);\n contact*=1.-.27*exp(-distance(vec2(bx,abs(p.z+3.12)),vec2(1.02,.39))*8.);\n float cocoon=clamp(.57*fine.g+.24*mid.g+.13*wide.g+.11*far.g,0.,1.);\n float under=bell((p.x+1.65)*1.2)*bell((p.z-.868)*2.1);\n float sun=direct*1.21+.05*shaft+.74*under;\n vec3 light=vec3(1.,1.,1.02)*ambient*(1.-.13*cocoon-.05*under)+vec3(1.145,1.022,.884)*sun*(1.-.69*cocoon);\n // Diffuse reflections at glancing angles, aligned to side windows.\n float cosV=max(view.y,.015);\n vec2 ref=p.xz-view.xz*(1.1/cosV);\n float glancing=pow(1.-cosV,3.);\n float edge=smoothstep(2.95,4.75,abs(ref.x));\n light+=.14*edge*(.32+.68*stripes(ref.y*.9))+.17*glancing;\n light*=mix(vec3(1.),vec3(.76,.89,.82),.86*bell((ref.x-2.55)*.95)*bell(ref.y*.98));\n return albedo*light*contact;\n}\nvec4 finishPixel(vec3 rgb,float alpha){\n rgb+=.012*(hash(gl_FragCoord.xy)-.5);\n rgb=mix(rgb,vec3(.86,.89,.77),min(.28,.005*length(eye-p)));\n rgb=rgb*(1.+.085*rgb)/(.92+.41*rgb);\n rgb*=vec3(1.02,1.,.984);rgb=rgb*1.10-.024;\n return vec4(pow(max(rgb,vec3(0)),vec3(1./2.2)),alpha);\n}\nvoid main(){\n if(flower&&((eye.z>-.03&&p.z<-.029)||(eye.z<-.03&&p.z>-.029)))discard;\n vec3 N=normalize(n),V=normalize(eye-p),L=normalize(vec3(-1,.59,-.48));if(dot(N,V)<0.)N=-N;\n vec3 H=normalize(V+L);\n if(mode==4&&fiber>.1){\n   vec3 rgb;\n\n   float back=pow(1.-abs(dot(N,V)),2.);\n   float gleam=.5+.5*cos(p.x*2.65+p.y*3.+p.z*4.9+.45*V.x);\n   float ribbon=.5+.5*sin(p.x*4.2+p.y*3.55+p.z*1.5);\n   float nearKnot=exp(-distance(p,vec3(-2.06,2.34,.87))*4.);\n   float sheen=.12+.39*gleam+.19*back+.32*max(0.,dot(N,L))+.82*pow(max(0.,dot(N,H)),6.);\n   float key=fiber>1.5?.57+.32*ribbon+.74*bell((p.x-.52)*1.67)+.33*nearKnot:.60+.39*ribbon+.71*bell((p.x+2.27)*4.3)+.25*nearKnot;\n   rgb=(.52+sheen)*key*mix(base,vec3(1.,.833,.63),.36)+vec3(1.,.865,.71)*(.12+.12*nearKnot);\n   rgb+=vec3(.82,.66,.44)*pow(gleam,5.)*.31;\n   rgb=rgb*(fiber>1.5?.688:.674)/(1.+.12*rgb);\n   rgb+=vec3(1.,.77,.49)*.18*pow(max(0.,dot(N,H)),8.);\n   float shift=bell((p.x+1.24)*2.15)*bell((p.y-2.59)*8.)+.4*bell((p.x-.56)*2.6);\n   float winding=bell((p.y+.26-.88*(p.x+2.)-1.17)*8.)*smoothstep(.81,1.25,p.z);\n   float bounce=fiber>1.5? .29*shift+.085 : .45*winding+.12*bell((p.y-.7)*4.)+.021;\n   rgb+=vec3(1.,.797,.55)*bounce;\n   color=finishPixel(rgb,1.);return;\n }\n\n if(mode==1){color=finishPixel(stone(V),1.);return;}\n vec2 uv=abs(N.y)>.75?p.xz:vec2(abs(N.x)>.7?p.z:p.x,p.y);\n float s=(mode==3||mode==2||mode==5||mode<0||metal>.5)?sunlight():1.;float alpha=opacity;\n float height=p.y+.59*(p.x+4.29), windowZ=p.z-.48*(p.x+4.29);\n vec2 q=vec2(windowZ,height);\n float leaves=noise(q*1.37)*.51+.33*noise(q*5.)+.16*noise(q*13.);\n float ray=(s*.85+.15)*stripes(windowZ)*(1.-smoothstep(3.21,3.76,height))*(.08+.92*smoothstep(.31,.69,leaves));\n float lit=max(0.,dot(N,L));\n float wall=min(1.,abs(abs(p.x)-4.28));\n float ao=1.-.26*exp(-max(0.,p.y)*5.)*(1.-abs(N.y))-.18*exp(-wall*3.)-.17*exp(-abs(3.56-p.y)*4.);\n float sky=.525+.17*N.y+.14*max(0.,-N.x)+.22*exp(-wall*1.5);\n vec3 a=base;float spec=pow(max(dot(H,N),0.),mix(140.,8.,rough));\n float silk=0.;\n if(mode==2){a*=.90+.13*noise(uv*vec2(2.,55.))+.033*sin(uv.y*235.+3.*noise(uv*4.));sky+=.13+.16*bell((p.z-1.5)*2.);}\n if(mode==5){a*=.90+.11*noise(uv*32.)+.07*noise(uv*210.);sky+=.19+.35*dot(N,normalize(vec3(-1.,.82,.36)));lit=.18+.82*lit;\n  a*=.95+.055*sin(uv.x*510.+uv.y*46.+3.*noise(uv*41.));}\n if(mode==7){sky+=.52;lit=.07+abs(dot(N,L))*.27;sky+=.3*sin(p.y*3.+p.z*.7);}\n if(mode<0){a*=.84+.18*noise(uv*vec2(8.,.8))+.08*noise(uv*vec2(122.,2.));}\n sky+=.053*cos(p.z*2.+.46*p.x);\n vec3 rgb=a*(sky*ao+vec3(1.16,.98,.80)*lit*ray*1.81);\n rgb+=vec3(1.,.88,.65)*(spec*(.11+metal*.55)*(.32+ray));\n if(metal>.5){vec3 refl=reflect(-V,N);rgb=a*(.22+.75*abs(refl.y)+1.82*pow(max(0.,-refl.x),6.)+.40*ray)+vec3(1.,.85,.54)*spec*.89;}\n\n if(mode==8)rgb=vec3(1.22,1.13,1.02);\n if(mode==6){\n  float vista=noise(p.zy*1.6)+.23*noise(p.zy*6.);\n  rgb=mix(vec3(.94,1.,.63),vec3(2.38,2.27,2.14),smoothstep(-.18,1.42,vista+.24*p.y));\n  if(abs(p.z)>8.65)rgb=vec3(.57,.53,.44)*(.47+.46*noise(p.xy*vec2(1.6,.4)));\n }\n if(mode==3){\n   float u=uv.x+.007*sin(p.y*1.68+uv.x*2.5);\n   float wav=.42*sin(u*18.+1.3*noise(uv*2.3))+.58*sin(u*7.25+.36*sin(p.y*1.6));\n   float threads=noise(vec2(u*103.,uv.y*.76))+.67*noise(vec2(uv.x*412.,uv.y*2.));\n   float edge=pow(1.-abs(dot(N,V)),2.3);\n   float panel=step(.59,opacity);\n   float pleat=sin(u*31.+.8*sin(u*12.+p.y*.24)+noise(vec2(u*6.,p.y*.25))*2.);\n   float edgeFold=pow(.5+.5*pleat,4.);\n   float band=.70+.23*wav+.17*threads+.15*noise(vec2(u*35.,.22*uv.y))+.14*pleat;\n   float cloud=smoothstep(.33,.69,leaves);\n   float streaks=bell((p.y+.58*p.x-.80)*4.)+.96*bell((p.y+.58*p.x-1.16)*7.);\n   float window=abs(N.x);\n   float wash=(.14+.86*cloud)*(.12+.88*stripes(windowZ))*(.41+.59*s);\n   float glimmer=(.044+.14*streaks+.142*wash)*(.51+.49*max(0.,wav));\n   vec3 dye=mix(base,vec3(.204,.26,.192),.16);\n   float edgeAO=1.-.28*exp(-p.y*4.)-.19*exp(-max(0.,3.58-p.y)*4.);\n   rgb=dye*band*(.77+.39*window+.10*wav+.33*wash)*edgeAO;\n   rgb+=vec3(1.,.96,.8)*(glimmer+.15*ray+.045*streaks)*edgeAO;\n   rgb+=vec3(1.,.92,.76)*(.06*bell((u+.74)*3.)+.043*pow(max(0.,dot(N,H)),3.));\n   float atHem=exp(-p.y*36.);\n   float selvedge=pow(.5+.5*sin(uv.x*22.3+.21*sin(p.y*2.4)),11.);\n   float corrugation=(1.-.65*panel);\n   rgb*=1.-.22*atHem-.26*edgeFold*corrugation-.10*selvedge;\n   float dazzle=bell((p.y+.73*p.x-3.42)*6.7)+.48*bell((p.y+.73*p.x-3.17)*12.);\n   float radiance=bell((p.x-1.79)*2.38)*(.80+.2*sin(p.x*31.));\n   rgb+=vec3(.47,.424,.34)*radiance*(dazzle+.077)*panel;\n   rgb*=1.-.11*panel-.065*window;\n   alpha=clamp(opacity+.107*wav+.106*(threads-.8)+.18*edge-.11*wash+.060*panel+.12*atHem+corrugation*(.21*edgeFold-.143*pleat+.22*selvedge),.095,.85);\n }\n if(mode<0&&base.r>.59){\n  float beam=bell((p.y+.62*p.x-.09)*5.)+.71*bell((p.y+.62*p.x-.46)*9.);\n  rgb*=.80+.036*noise(p.xy*vec2(38.,.5));\n  rgb+=vec3(1.,.87,.68)*(.37*beam*(.28+.76*leaves)+.02);\n }\n color=finishPixel(rgb,alpha);\n}\n",
  "shadowVS": "#version 300 es\nin vec3 position;\nvoid main(){vec3 a=position;gl_Position=vec4((a.z-a.x*.48+1.8)/10.5,(a.y+a.x*.59-1.6)/4.5,a.x/8.,1.);}",
  "shadowFS": "#version 300 es\nprecision highp float;\nout vec4 color;void main(){color=vec4(1.);}",
  "floorVS": "#version 300 es\nin vec3 position;\nuniform vec2 slope;\nout float h;\nvoid main(){\n h=position.y;\n gl_Position=vec4((position.xz+slope*h)/vec2(4.5,9.),0.,1.);\n}",
  "floorFS": "#version 300 es\nprecision highp float;\nin float h;\n\nout vec4 col;\nvoid main(){\n if(h<.001||h>3.53)discard;\n col=vec4(1.,1.,1.-smoothstep(.0,.55,h),1.);\n}",
  "classic": "\n #extension GL_OES_standard_derivatives : enable\n precision highp float;\n varying vec3 point, normal;\n varying vec2 artUv;\n uniform sampler2D plates, original, stitchMask, gardenShade;\n uniform vec3 fallback, eye;\n uniform float kind;\n float hash(vec2 p){\n  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));\n  a+=dot(a,a.yzx+33.33);\n  return fract((a.x+a.y)*a.z);\n }\n float noise(vec2 p){\n  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);\n }\n float bell(float x){return exp(-x*x);}\n float grain(vec2 p){\n  float detail=noise(p);\n  return mix(detail,.5,smoothstep(.23,1.05,length(fwidth(p))));\n }\n float pattern(vec2 p,float f){\n  float amplitude=1.-smoothstep(.19,.81,length(fwidth(p*f)));\n  return .5+.25*(sin(p.x*f)+sin(p.y*f))*amplitude;\n }\n float sunRays(vec3 p){\n  float dx=p.x+3.72;\n  float z=p.z-.37*dx;\n  float stripes=abs(fract((z+.125)*.806)-.5);\n  float trans=.32+.68*smoothstep(.020,.09,stripes);\n  float sill=smoothstep(.0,.14,p.y+.54*dx)*(1.-smoothstep(3.05,3.37,p.y+.54*dx));\n  float foliage=noise(vec2(z*3.3,p.y*.6+dx*.79))*.59+noise(vec2(z*11.1,p.y+dx))* .41;\n  return trans*sill*(.31+.69*smoothstep(.18,.77,foliage));\n }\n float boxShadow(vec2 p,vec2 bounds, float spread){\n  return exp(-dot(max(abs(p)-bounds,0.)/spread,max(abs(p)-bounds,0.)/spread));\n }\n vec3 wallTop(vec3 rgb){\n  return max(vec3(0),rgb);\n }\n void main(){\n  vec3 N=normalize(normal),V=normalize(eye-point),L=normalize(vec3(-1.,.73,.42));\n  if(dot(N,V)<0.)N=-N;\n  vec3 H=normalize(V+L);\n  float daylight=sunRays(point);\n  float lambert=.71+.32*max(0.,dot(N,L))+.12*max(0.,N.y);\n  vec3 rgb=fallback;\n  float opacity=1.;\n  if(kind==1.){\n    // Exact planar UVs for the existing signed main wall. The room does not use this plate.\n    gl_FragColor=vec4(texture2D(plates,artUv).rgb,1.);return;\n  }\n  if(kind==3.){\n   // Match the crop window of the archived front photograph. Finite-difference normals\n   // respond to existing stitch edges, so the weave never introduces new scales.\n   vec2 px=vec2(1./1280.,1./960.);\n   vec2 source=vec2(299./1280.,1.-525./960.)+artUv*vec2(646./1280.,367./960.);\n   vec3 img=texture2D(original,source).rgb;\n   vec2 cover=vec2(23./684.,1.-382./400.)+artUv*vec2(646./684.,367./400.);\n   float embroidery=smoothstep(.08,.9,texture2D(stitchMask,cover).r);\n   vec2 uvPx=vec2(cover.x*684.,(1.-cover.y)*400.);\n   float plant=step(158.,uvPx.x)*step(uvPx.x,608.)*step(226.,uvPx.y)*step(uvPx.y,382.);\n   float yellowGreen=smoothstep(.069,.110,img.g-img.b)*smoothstep(.25,.39,img.g)*(1.-smoothstep(.058,.106,img.r-img.g));\n   embroidery=max(embroidery,plant*yellowGreen);\n   vec3 luma=vec3(.299,.587,.114);\n   float gx=dot(texture2D(original,source+vec2(px.x,0.)).rgb-texture2D(original,source-vec2(px.x,0.)).rgb,luma);\n   float gy=dot(texture2D(original,source+vec2(0.,px.y)).rgb-texture2D(original,source-vec2(0.,px.y)).rgb,luma);\n   vec3 stitchNormal=normalize(N-vec3(gx*1.42,gy*1.37,0.));\n   float stitchLight=dot(stitchNormal,L)-dot(N,L);\n   float gold=smoothstep(.085,.32,img.g-img.b)*smoothstep(.40,.76,img.r);\n   float shine=pow(max(0.,dot(stitchNormal,H)),11.)*.105*gold;\n   vec3 thread=img*(1.+(.22+.14*gold)*stitchLight)+shine*vec3(1.,.83,.55);\n   float woven=pattern(point.xy,1150.);\n   float irregular=grain(point.xy*vec2(142.,88.));\n   float rim=pow(1.-abs(dot(V,N)),3.);\n   vec3 silk=vec3(.814,.816,.725)*(.93+.055*woven+.045*irregular)+vec3(.096,.083,.051)*daylight;\n   rgb=mix(silk,thread,embroidery);\n   opacity=mix(.185+.055*woven+.06*rim,.995,embroidery);\n  }else if(kind==4.){\n   vec2 p=point.xz;\n   vec2 shadowUv=(p-vec2(-3.76,-7.8))/vec2(7.52,12.8);\n   float bamboo=texture2D(gardenShade,shadowUv).r;\n   float window=abs(fract((p.y-.37*(p.x+3.72)+.125)*.806)-.5);\n   float mottling=.59+.41*noise(p*1.15);\n   float sun=daylight*(1.-.84*bamboo)*(.42+.58*smoothstep(.035,.15,window));\n   vec2 tile=vec2(p.x/1.21,p.y/1.38);\n   vec2 joints=abs(fract(tile+.5)-.5);\n   float seams=1.-smoothstep(.0007,.0028+.52*length(fwidth(tile)),min(joints.x,joints.y));\n   float stones=noise(floor(tile))*.059+noise(p*1.83)*.063+grain(p*21.)*.047+grain(p*190.)*.019;\n   rgb*=.898+stones-.056*seams;\n   rgb*=vec3(.681,.655,.609)+vec3(.46,.401,.300)*sun+.11*mottling+.09*pow(1.-max(0.,V.y),3.);\n   float spread=.19*boxShadow(p-vec2(-.78,.413),vec2(.54,.055),.18);\n   for(int ix=0;ix<2;ix++){\n    float x=ix==0? -1.795:-.205;\n    vec2 foot=p-vec2(x,.47);\n    rgb*=1.-.26*boxShadow(foot,vec2(.059,.280),.033)\n           -.16*boxShadow(foot-vec2(.102,-.041),vec2(.056,.27),.115);\n   }\n   rgb*=1.-spread-.17*boxShadow(p-vec2(0.,-4.31),vec2(2.09,.03),.10)\n       -.12*boxShadow(p-vec2(1.31,-2.62),vec2(1.05,.15),.20);\n   rgb*=1.-.116*bell((abs(p.x)-3.72)*8.5);\n  }else if(kind==5. || kind==8. || kind==12. || kind==13.){\n   vec2 wood=kind==12.?vec2(point.x+point.z,point.y):vec2(point.z+point.y,point.x);\n   if(kind==5.)wood=vec2(point.z,point.x);\n   float pore=grain(wood*vec2(205.,10.3));\n   float ring=sin(wood.x*94.+noise(wood*vec2(10.,1.3))*4.2);\n   ring*=1.-smoothstep(.15,.95,length(fwidth(wood*93.)));\n   float slow=noise(wood*vec2(23.,1.1));\n   rgb*=lambert*(.902+.116*slow+.066*pore+.026*ring);\n   rgb+=vec3(.14,.10,.061)*pow(max(0.,dot(N,H)),12.);\n   rgb*=1.-.10*bell(point.y*8.5);\n  }else if(kind==9.){\n   vec3 R=reflect(-V,N);\n   float reflection=.68+.30*abs(R.y)+.14*max(0.,-R.x);\n   float brush=grain(vec2((point.x+point.y)*531.,point.z*13.));\n   float sheen=pow(max(0.,dot(N,H)),28.);\n   rgb=fallback*(reflection+.12*daylight)*(.968+.064*brush)+vec3(.46,.342,.178)*sheen;\n  }else if(kind==11.){\n   float vein=noise(point.xz*vec2(20.,27.))*.075;\n   float mineral=grain(vec2(point.x+point.z,point.y+point.z)*260.);\n   rgb*=lambert*(.90+vein+mineral*.115)*(1.-.22*bell(point.y*56.));\n   rgb+=.11*pow(max(0.,dot(N,H)),19.);\n  }else if(kind==10.){\n   vec2 p=vec2(abs(N.x)>.7?point.z:point.x,point.y);\n   float folds=.5+.5*sin(p.x*28.7+.38*sin(p.x*5.+p.y*.37));\n   float warp=grain(vec2(p.x*152.,p.y*4.2));\n   float weft=pattern(p,768.);\n   float rib=pow(folds,6.);\n   float lit=.92+.085*daylight+.105*folds;\n   rgb*=lit*(.87+.10*warp+.06*weft-.09*rib);\n   rgb+=daylight*vec3(.151,.12,.078);\n   rgb*=1.-.14*bell(point.y*7.8)-.09*bell((point.y-3.28)*8.);\n   float outer=step(.7,abs(N.x));\n   float bay=noise(vec2(floor((point.z+7.8)/1.24),8.));\n   float stroke=bell((point.y+.49*(point.z+2.1)-2.2)*4.4)+.81*bell((point.y+.47*(point.z+2.1)-1.8)*5.8);\n   float refraction=clamp(.41*daylight+.20*stroke,0.,.56);\n   rgb*=1.-outer*(.17+.19*bay);\n   rgb+=vec3(.28,.234,.184)*refraction*outer;\n   opacity=clamp(.34+.28*rib+.12*warp+.10*pow(1.-abs(dot(V,N)),2.)-.113*daylight+outer*(.044+.22*bay),.24,.86);\n  }else if(kind==6.){\n   rgb*=.88+.12*lambert+.18*grain(point.zy*10.);\n   rgb=mix(rgb,vec3(.80,.817,.65),.14*daylight);\n  }else if(kind==7.){\n   float haze=noise(point.zy*.75)+.38*noise(point.zy*2.97)+.14*noise(point.zy*9.);\n   rgb=mix(vec3(.75,.77,.60),vec3(.992,.972,.864),smoothstep(.04,1.04,haze+.22*point.y));\n  }else if(kind==14.){\n   rgb*=.89+.08*noise(point.xz*2.2)+.05*pattern(point.xz,177.);\n  }else if(kind==15.){\n   rgb*=.94+.059*grain(point.xy*7.);\n   rgb+=.095*daylight;\n  }else{\n   rgb*=.88+.16*daylight+.055*grain(point.xy*56.);\n  }\n  float distanceFog=min(.095,.006*length(eye-point));\n  rgb=mix(rgb,vec3(.805,.826,.744),distanceFog);\n  gl_FragColor=vec4(wallTop(rgb),opacity);\n }\n"
};

function classicFinalGeometry(){
 const W=1672,H=941,aspect=W/H,eyeHeight=1.62,k=1.76;
 const screen={x:-1,z:.47,w:1.48,h:1.48*367/646,base:.68};
function multiply(a,k){return a.map(x=>x*k)}
function projected(x,y,depth){
 return [(2*x/W-1)*depth*aspect/k, eyeHeight+(1-2*y/H)*depth/k, -depth];
}

function surfaces(){
 const collection=[];
 const leafCasters=[];
 function face(kind,fallback,points,uvs=[[0,1],[1,1],[1,0],[0,0]],batch=null){
  const [a,b,c]=points;
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
  const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const magnitude=Math.hypot(...cross);
  if(magnitude<1e-9)return;
  const n=cross.map(x=>x/magnitude);
  const vertices=[0,1,2,0,2,3].flatMap(i=>[...points[i],...uvs[i],...n]);
  if(batch){batch.vertices.push(...vertices);return;}
  collection.push({kind,fallback,vertices});
 }
 // Rounded edges remain inside the previous frame envelope.
 function block(kind,color,x,y,z,w,h,d,bevel=0){
  const batch={kind,fallback:color,vertices:[]};
  collection.push(batch);
  const center=[x,y,z],half=[w,h,d].map(v=>v/2);
  const r=Math.min(bevel,...half)*.99;
  const point=(axis,sign,j,k,a,b)=>center.map((v,i)=>v+(i===axis?sign*half[i]:i===j?a:b));
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
    const j=(axis+1)%3,k=(axis+2)%3;
    const u=half[j]-r,v=half[k]-r;
    face(kind,color,[[-u,-v],[u,-v],[u,v],[-u,v]].map(([a,b])=>point(axis,sign,j,k,a,b)),undefined,batch);
  }
  if(!r)return;
  for(let axis=0;axis<3;axis++)for(const su of [-1,1])for(const sv of [-1,1]){
   const j=(axis+1)%3,k=(axis+2)%3;
   const edge=(t,q)=>{
    const p=center.slice();p[axis]+=t*(half[axis]-r);
    p[j]+=su*(half[j]-r+Math.cos(q)*r);p[k]+=sv*(half[k]-r+Math.sin(q)*r);
    return p;
   };
   for(let i=0;i<3;i++){
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
    face(kind,color,[edge(-1,a),edge(1,a),edge(1,b),edge(-1,b)],undefined,batch);
   }
  }
  for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){
   const corners=[[1,0,0],[0,1,0],[0,0,1],[1,0,0]].map(v=>center.map((p,i)=>p+[sx,sy,sz][i]*(half[i]-r+v[i]*r)));
   face(kind,color,corners,undefined,batch);
  }
 }
 const roomX=3.72, ceiling=3.28;
 const stone=[.790,.748,.668], timber=[.65,.548,.416], oak=[.771,.675,.513];
 const curtain=[.62,.687,.592], mint=[.59,.675,.574], lime=[.813,.797,.707];
 const brass=[.699,.552,.331], paleStone=[.806,.786,.722];
 face(4,stone,[[-roomX,0,-7.8],[roomX,0,-7.8],[roomX,0,4.94],[-roomX,0,4.94]]);
 face(15,[.724,.764,.665],[[-roomX,ceiling,-7.8],[roomX,ceiling,-7.8],[roomX,0,-7.8],[-roomX,0,-7.8]]);
 face(14,[.947,.924,.859],[[-roomX,ceiling,4],[roomX,ceiling,4],[roomX,ceiling,-7.8],[-roomX,ceiling,-7.8]]);
 for(let z=-7.75;z<4.;z+=.145){
  if([-6.27,-3.22,.52,3.08].some(center=>Math.abs(center-z)<.37))continue;
  block(5,timber,0,3.226,z,7.44,.107,.074);
 }
 for(const x of [-.98,0,.98]){
  block(9,[.437,.361,.264],x,3.168,-3.66,.067,.025,.047,.005);
  block(14,[1.,.923,.752],x,3.153,-3.66,.04,.005,.023,.002);
 }
 for(const x of [-roomX,roomX]){
  const side=Math.sign(x);
  const backdrop=side*5.98;
  face(7,[1,1,1],[[backdrop,5.1,6.7],[backdrop,5.1,-10],[backdrop,-.12,-10],[backdrop,-.12,6.7]]);
  block(15,[.649,.69,.556],side*4.93,-.104,-2.,2.44,.2,15.7);
  block(8,oak,x,3.233,-1.9,.096,.09,11.80);
  block(9,brass,side*3.701,.015,-1.9,.02,.028,11.80);
  for(let z=-7.8;z<4.;z+=1.24){
   const end=Math.min(4,z+1.24);
   block(8,z>2.9?lime:[.702,.650,.547],side*3.728,1.61,z,.085,3.23,z>2.9?.151:.055);
   for(let i=0;i<8;i++){
    const a=z+.032+i*(end-z-.064)/8,b=z+.032+(i+1)*(end-z-.064)/8;
    const xx=t=>side*(3.683+.027*Math.cos((t-z)*Math.PI*5.1));
    face(10,Math.round((z+7.8)/1.24)%3===1?mint:curtain,[[xx(a),3.21,a],[xx(b),3.21,b],[xx(b),.027,b],[xx(a),.027,a]]);
   }
  }
 }
 let seed=249546;
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
 const range=(a,b)=>a+(b-a)*rand();
 const leafColors=[[.43,.51,.300],[.55,.61,.342],[.67,.70,.443],[.52,.581,.356],[.697,.704,.455]];
 const leaves=leafColors.map(fallback=>({kind:6,fallback,vertices:[]}));
 collection.push(...leaves);
 for(const side of [-1,1])for(let i=0;i<40;i++){
  const x=side*range(3.83,5.73),z=range(-9.6,5.5),h=range(2.35,4.93);
  const tiltZ=range(-.74,.74),tiltX=range(-.32,.36);
  const stem=t=>[x+tiltX*t,h*t,z+tiltZ*t];
  function segment(a,b,r,batch){
   const p=[a,b,[b[0],b[1],b[2]+r],[a[0],a[1],a[2]+r]];
   face(6,batch.fallback,p,undefined,batch);
   if(side<0)leafCasters.push(p);
  }
  const stemBatch=leaves[i%3];
  segment(stem(0),stem(1),range(.020,.052),stemBatch);
  for(let j=0;j<7;j++){
   const a=stem(range(.11,.94)),sideZ=rand()<.5?-1:1;
   const b=[a[0]+range(-.17,.28),a[1]+range(.11,.51),a[2]+sideZ*range(.25,.86)];
   segment(a,b,.0055,stemBatch);
   for(let m=0;m<6;m++){
    const t=range(.24,1.18);
    const a1=a.map((v,i)=>v+(b[i]-v)*t);
    const v=[range(-.11,.13),range(-.24,.20),sideZ*range(.052,.264)];
    const l=range(.015,.036), off=range(-.025,.029);
    const b1=a1.map((p,i)=>p+v[i]*.41+[off,l,0][i]);
    const c1=a1.map((p,i)=>p+v[i]);
    const d1=a1.map((p,i)=>p+v[i]*.47+[-off,-l,0][i]);
    const batch=leaves[Math.floor(rand()*leaves.length)];
    const middle=a1.map((p,i)=>(b1[i]+d1[i])*.5+[.014,.006,0][i]);
    const heel=a1.map((p,i)=>(p+b1[i])*.5);
    const polygon=[a1,b1,c1,d1];
    face(6,batch.fallback,[a1,heel,b1,middle],undefined,batch);
    face(6,batch.fallback,[a1,middle,d1,a1],undefined,batch);
    face(6,batch.fallback,[middle,b1,c1,d1],undefined,batch);
    if(side<0)leafCasters.push(polygon);
   }
  }
 }
 const wallDepth=eyeHeight*k/(2*783/H-1);
 const mainCorners=[[439,188],[1232,188],[1232,783],[439,783]];
 const [a,b,c,d]=mainCorners.map(([x,y])=>projected(x,y,wallDepth));
 block(15,[.269,.334,.253],0,(a[1]+d[1])/2,-wallDepth-.053,b[0]-a[0],a[1]-d[1],.101);
 face(1,[.15,.23,.17],[a,b,c,d],mainCorners.map(([x,y])=>[x/W,1-y/H]));
 block(9,brass,0,.008,-wallDepth+.009,b[0]-a[0],.013,.021);
 // The original R06 bench in front of the main wall, with true sides and legs.
 block(13,[.598,.417,.267],1.456,.316,-2.74,1.93,.035,.317,.011);
 block(13,[.456,.325,.238],1.457,.277,-2.74,1.64,.047,.228,.005);
 for(const x of [.69,2.21])for(const z of [-2.848,-2.632])
  block(13,[.499,.346,.215],x,.143,z,.047,.285,.043,.003);

 const {x,z,w,h,base}=screen,top=base+h,postTop=top+.082;
 for(const side of [-1,1]){
  const support=x+side*(w/2+.055);
  block(11,paleStone,support,.039,z,.138,.066,.62,.009);
  block(11,multiply(paleStone,.80),support,.009,z,.115,.018,.573,.003);
  block(12,oak,support,(postTop+.07)/2,z,.064,postTop-.07,.075,.0043);
  block(9,brass,x+side*(w/2+.006),(base+top)/2,z,.028,h+.05,.050,.0021);
  block(8,[.842,.778,.655],x+side*(w/2-.010),(base+top)/2,z,.016,h-.025,.029,.0014);
 }
 for(const y of [base,top]){
  block(9,brass,x,y,z,w+.045,.031,.05,.0023);
  block(8,[.842,.778,.655],x,y+(y===base?.016:-.016),z,w-.006,.011,.032,.0011);
 }
 face(3,[0,0,0],[[x-w/2,top,z],[x+w/2,top,z],[x+w/2,base,z],[x-w/2,base,z]]);

 block(15,lime,-2.37,1.65,4,2.7,3.30,.14);
 block(15,lime,2.37,1.65,4,2.7,3.30,.14);
 block(15,lime,0,2.91,4,2.15,.78,.16);
 block(15,[.735,.783,.691],0,1.65,4.83,7.4,3.32,.12);
 for(const side of [-1,1]){
  block(8,oak,side*1.075,1.35,3.87,.071,2.70,.13);
  for(let i=0;i<5;i++){
   const q=side*(1.34+i*.43),t=3.82-i*.14;
   face(10,curtain,[[q-.16,3.12,t],[q+.32,3.12,t],[q+.32,.06,t],[q-.16,.06,t]]);
  }
 }
 return {collection:collection.filter(b=>b.vertices.length),leafCasters};
}

function projectedGarden(casters){
 const plane=document.createElement('canvas');plane.width=512;plane.height=896;
 const ctx=plane.getContext('2d');
 ctx.fillStyle='black';ctx.fillRect(0,0,plane.width,plane.height);
 const shadows=new Path2D();
 function project([x,y,z]){
   return [(x+y/.54+3.76)*plane.width/7.52,(1-(z+y*.37/.54+7.8)/12.8)*plane.height];
 }
 for(const polygon of casters){
  if(polygon[0][1]>.08&&polygon[0][1]<4.3){
   polygon.map(project).forEach(([x,y],i)=>i===0?shadows.moveTo(x,y):shadows.lineTo(x,y));
   shadows.closePath();
  }
 }
 ctx.fillStyle='white';ctx.filter='blur(3.3px)';ctx.fill(shadows,'evenodd');
 ctx.filter='blur(1.45px)';ctx.fillStyle='rgba(255,255,255,.26)';ctx.fill(shadows);
 return plane;
}


 const scene=surfaces();
 scene.projectedGarden=projectedGarden(scene.leafCasters);
 return scene;
}
